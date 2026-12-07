"""화면 점검: 시뮬레이션 14단계, 직접 요청, 보증기관 판정, devnet 탭, 모바일 넘침."""
import asyncio, sys, pathlib, json, base64
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = 'file://' + str(ROOT / 'dist' / 'index.html')
OUT = pathlib.Path('/tmp')
fails = []

def expect(cond, msg):
    print(('  ok ' if cond else '  FAIL ') + msg)
    if not cond: fails.append(msg)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1360, 'height': 900})
        errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(URL); await pg.wait_for_timeout(500)
        await pg.screenshot(path=str(OUT / 'demo_top.png'))
        await pg.click('#btnSetup'); await pg.wait_for_timeout(900)
        expect((await pg.inner_text('#expo')) == '200억원', 'setup expo 200억원')
        expect((await pg.inner_text('#stBadge')) == '활성', 'badge 활성')
        tags = []
        for i in range(14):
            await pg.click('#btnNext'); await pg.wait_for_timeout(700)
            lr = await pg.inner_text('#lastResult')
            print(f'{i+1:2d}', lr[:120])
            if i == 2:
                chips = await pg.eval_on_selector_all('#checks span', 'els=>els.map(e=>e.className[0]+e.textContent).join(" ")')
                print('   chips', chips)
            if i == 0:
                await pg.wait_for_timeout(200)
                await pg.screenshot(path=str(OUT / 'demo_pay.png'), clip={'x': 0, 'y': 0, 'width': 1360, 'height': 1400}, full_page=True)
        tags = await pg.eval_on_selector_all('#script em', 'els=>els.map(e=>e.textContent).join(",")')
        print('tags', tags)
        expo = await pg.inner_text('#expo'); ctrl = await pg.inner_text('#ctrl')
        print('final expo', expo, 'ctrl', ctrl, await pg.inner_text('#stBadge'))
        audit = await pg.inner_text('#audit'); print('audit', audit)
        expect('일치' in audit and '불일치' not in audit, 'audit 일치')
        print('byPayee', (await pg.inner_text('#byPayee')).replace('\n', ' | '))
        print('guar', await pg.inner_text('#gExpo'), await pg.inner_text('#gRwe'), await pg.inner_text('#gRate'), await pg.inner_text('#gVerdict'))
        # ρ 켜기와 한도 낮추기
        await pg.check('#rhoToggle'); await pg.wait_for_timeout(100)
        print('rho on', await pg.inner_text('#gExpo'), await pg.inner_text('#gVerdict'))
        await pg.eval_on_selector('#limSlider', 'e=>{e.value=5;e.dispatchEvent(new Event("input"))}'); await pg.wait_for_timeout(100)
        v = await pg.inner_text('#gVerdict'); print('limit 5', v)
        expect(v.startswith('거절'), 'limit 5 → 거절')
        await pg.screenshot(path=str(OUT / 'demo_1360.png'), full_page=True)
        # 잠금 상태 직접 요청
        await pg.fill('#fAmt', '3'); await pg.click('#btnFree'); await pg.wait_for_timeout(300)
        v = await pg.inner_text('#lastResult'); print('free locked', v)
        expect('거절' in v, 'locked → 거절')
        # 다시 시작
        await pg.click('#btnRestart'); await pg.wait_for_timeout(900)
        expect((await pg.inner_text('#expo')) == '200억원', 'restart expo 200억원')
        await pg.select_option('#fPayee', '__none'); await pg.click('#btnFree'); await pg.wait_for_timeout(300)
        v = await pg.inner_text('#lastResult'); print('free none', v); expect('화이트리스트' in v, 'unregistered → whitelist')
        await pg.select_option('#fPayee', 'steel'); await pg.select_option('#fCat', '5'); await pg.click('#btnFree'); await pg.wait_for_timeout(300)
        v = await pg.inner_text('#lastResult'); print('free cat', v)
        await pg.select_option('#fCat', '0'); await pg.check('input[name=fEv][value=sample]'); await pg.click('#btnFree'); await pg.wait_for_timeout(300)
        v = await pg.inner_text('#lastResult'); print('free ok', v); expect('지급' in v, 'sample evidence → 지급')
        # 자동 재생 2단계
        await pg.click('#btnRestart'); await pg.wait_for_timeout(900)
        await pg.click('#btnAuto'); await pg.wait_for_timeout(3600)
        await pg.click('#btnAuto'); await pg.wait_for_timeout(1700)
        done = await pg.eval_on_selector_all('#script li.done', 'els=>els.length')
        print('auto done steps', done); expect(done >= 2, 'autoplay advanced')
        # devnet: 실제 devnet에서 받아 둔 계정 원본으로 RPC 응답을 흉내 낸다
        dump = json.loads((ROOT.parent / 'runs' / 'dump_2026-11-19.json').read_text(encoding='utf-8'))
        def acct(k):
            b = dump['accounts'].get(k)
            return None if b is None else {'data': [b, 'base64'], 'executable': False, 'lamports': 1, 'owner': dump['programId'], 'rentEpoch': 0, 'space': len(base64.b64decode(b))}
        async def rpc(route):
            req = json.loads(route.request.post_data or '{}')
            m, prm = req.get('method'), req.get('params', [])
            ctx = {'slot': 1}
            if m == 'getAccountInfo': res = {'context': ctx, 'value': acct(prm[0])}
            elif m == 'getMultipleAccounts': res = {'context': ctx, 'value': [acct(k) for k in prm[0]]}
            elif m == 'getTokenAccountBalance':
                a = str(dump['vaultTokenAmount']); res = {'context': ctx, 'value': {'amount': a, 'decimals': 0, 'uiAmount': float(a), 'uiAmountString': a}}
            else: res = None
            await route.fulfill(status=200, content_type='application/json', body=json.dumps({'jsonrpc': '2.0', 'id': req.get('id'), 'result': res}))
        await pg.route('https://api.devnet.solana.com/**', rpc)
        await pg.click('button[data-mode=devnet]'); await pg.wait_for_timeout(300)
        print('devnet note', await pg.inner_text('#modeNote'))
        expect(await pg.is_visible('#dvRead'), 'devnet read tab visible')
        await pg.click('#btnReadChain'); await pg.wait_for_timeout(2500)
        v = await pg.inner_text('#lastResult'); print('read chain', v)
        expect('지급구간 10건' in v and '120억원' in v, 'devnet read decodes the real dump')
        await pg.click('#dvTabRun'); await pg.wait_for_timeout(200)
        await pg.fill('#programId', ''); await pg.click('#btnWalletBurner'); await pg.wait_for_timeout(300)
        print('burner no pid', await pg.inner_text('#lastResult'))
        await pg.screenshot(path=str(OUT / 'demo_devnet.png'), full_page=False)
        await pg.click('button[data-mode=sim]'); await pg.wait_for_timeout(300)
        expect(not await pg.is_disabled('#btnSetup'), 'sim setup enabled again')
        print('errors', errs); expect(not errs, 'no console errors')
        m = await b.new_page(viewport={'width': 390, 'height': 844})
        merr = []
        m.on('pageerror', lambda e: merr.append(str(e)))
        await m.goto(URL); await m.wait_for_timeout(300)
        await m.click('#btnSetup'); await m.wait_for_timeout(500)
        for i in range(9):
            await m.click('#btnNext'); await m.wait_for_timeout(250)
        ov = await m.evaluate('[document.documentElement.scrollWidth, document.documentElement.clientWidth]')
        print('mobile overflow', ov); expect(ov[0] <= ov[1], 'mobile no overflow')
        print('mirror', await m.inner_text('#lastMirror'))
        await m.screenshot(path=str(OUT / 'demo_390.png'), full_page=True)
        expect(not merr, 'mobile no errors')
        await b.close()
    print('FAILS', fails)
    sys.exit(1 if fails else 0)

asyncio.run(main())
