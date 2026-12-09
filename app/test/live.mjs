// Solana devnet을 직접 읽어 이 저장소의 실행 기록과 대조한다. 지갑도 설치도 필요 없다(Node 18 이상).
//   node app/test/live.mjs            (다른 RPC를 쓰려면 RPC=https://... node app/test/live.mjs)
// 확인하는 것
//   1. 두 프로그램(SEA 층, 토큰 층)이 devnet에 실행 가능한 프로그램으로 있다
//   2. 12.05 실행 49건이 기록대로 끝났다(지급·거절 기록은 성공 거래, 체인 거절 2건은 오류 6015·6021)
//   3. 11.19 SEA의 계정 22개가 저장소의 원본(runs/dump_2026-11-19.json)과 바이트 단위로 같다
import { readFileSync } from 'fs';

const RPC = process.env.RPC || 'https://api.devnet.solana.com';
const here = (p) => new URL(p, import.meta.url);
const txlog = JSON.parse(readFileSync(here('../../runs/scrubber_2026-12-05/txlog.json'), 'utf8'));
const dump = JSON.parse(readFileSync(here('../../runs/dump_2026-11-19.json'), 'utf8'));
const PROGRAMS = { 'SEA 층': '3Xt2VczMskvymWUzv8qMGfoQ1mERn6PFNN1FAutFA4Ug', '토큰 층': '2TPWvTAZb56eRjvTUJfkakqa7NMABpUMsactGQmpYpKW' };

async function rpc(method, params) {
  for (let i = 0; ; i++) {
    const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
    if (r.status === 429 && i < 5) { await new Promise((ok) => setTimeout(ok, 1500 * (i + 1))); continue; }
    const j = await r.json();
    if (j.error) throw new Error(method + ': ' + JSON.stringify(j.error));
    return j.result;
  }
}

export async function verify(txlog, dump, rpc, log = console.log) {
  let bad = 0;
  const line = (ok, text) => { if (!ok) bad++; log((ok ? 'OK   ' : 'FAIL ') + text); };

  const ids = Object.values(PROGRAMS);
  const progs = (await rpc('getMultipleAccounts', [ids, { encoding: 'base64', dataSlice: { offset: 0, length: 0 } }])).value;
  Object.keys(PROGRAMS).forEach((name, i) => line(!!progs[i] && progs[i].executable, `${name} 프로그램 ${ids[i]} 실행 가능`));

  const st = (await rpc('getSignatureStatuses', [txlog.map((t) => t.sig), { searchTransactionHistory: true }])).value;
  let match = 0;
  txlog.forEach((t, i) => {
    const want = (t.result.match(/오류 (\d+)/) || [])[1];
    const s = st[i];
    const got = s && s.err ? String((JSON.stringify(s.err).match(/"Custom":(\d+)/) || [])[1]) : null;
    const ok = !!s && (want ? got === want : s.err === null);
    if (ok) match++; else line(false, `거래 ${t.no}번 ${t.label}: 기대 ${want ? '오류 ' + want : '성공'}, 실제 ${s ? (s.err ? JSON.stringify(s.err) : '성공') : '찾지 못함'}`);
  });
  line(match === txlog.length, `12.05 실행 거래 ${match}/${txlog.length}건이 기록과 일치(체인 거절 ${txlog.filter((t) => /오류/.test(t.result)).length}건 포함)`);

  const keys = Object.keys(dump.accounts);
  const acc = (await rpc('getMultipleAccounts', [keys, { encoding: 'base64' }])).value;
  let same = 0;
  keys.forEach((k, i) => { if (acc[i] && acc[i].data[0] === dump.accounts[k]) same++; else line(false, `계정 ${k} 가 원본과 다름`); });
  line(same === keys.length, `11.19 SEA 계정 ${same}/${keys.length}개가 저장소 원본과 바이트 단위로 일치`);
  return bad;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  log_header();
  const bad = await verify(txlog, dump, rpc);
  console.log(bad ? `\n${bad}건이 다릅니다.` : '\n모두 일치합니다. Solana Explorer 링크는 runs/ 의 기록에 있습니다.');
  process.exit(bad ? 1 : 0);
}
function log_header() { console.log(`devnet RPC: ${RPC}\n`); }
