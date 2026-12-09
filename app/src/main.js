import { Buffer } from 'buffer';
import { SCENARIO, SCRIPT, REASONS, EOK, BPS, PARTIAL_BPS, evidenceText } from './scenario.js';
import { createSimEngine } from './sim.js';
import {
  createChainEngine, createReadonlyEngine, sha256, injectedWallet, burnerWallet, explorerAddr,
} from './chain.js';

if (typeof window !== 'undefined' && !window.Buffer) window.Buffer = Buffer;

const $ = (id) => document.getElementById(id);
// devnet에 배포한 프로그램과, 그 프로그램으로 시나리오 14단계를 실제로 돌린 SEA(2026-11-19 실행)
const DEFAULT_PROGRAM_ID = '3Xt2VczMskvymWUzv8qMGfoQ1mERn6PFNN1FAutFA4Ug';
const DEFAULT_VAULT = 'DQuLTN6FuGws5HHsaWA2jPeydVWvngWztJCNCRyhh5c9';
const PID_KEY = 'gai_demo_program_id';
const RHO = 0.95;
const CHECKS = ['활성 상태', '집행기간', '화이트리스트', '카테고리', '카테고리 한도', '증빙 참조값', 'SEA 잔액'];

const ui = {
  mode: 'sim', dv: 'read', engine: createSimEngine(), step: 0, busy: false, results: [], last: null,
  pulse: null, R: 0.3, limit: 40, rho: false, auto: false, wallet: null, connected: false, prevExpo: null, lastSegCount: 0, check: null,
};

// ───────── 표기 ─────────
function won(n) {
  if (n == null || isNaN(n)) return '-';
  if (n === 0) return '0원';
  const e = n / EOK;
  if (Math.abs(e) >= 0.01) return `${e.toLocaleString('ko-KR', { maximumFractionDigits: 2 })}억원`;
  return `${n.toLocaleString('ko-KR')}원`;
}
const hex = (b) => Array.from(b || []).map((x) => x.toString(16).padStart(2, '0')).join('');
const shortHex = (b) => (b && Array.from(b).some((x) => x !== 0) ? '0x' + hex(b).slice(0, 8) + '…' : '없음');
const coefText = (s) => (!s.executed ? '—' : s.coefBps === BPS ? '1' : s.coefBps === PARTIAL_BPS ? '0.5' : s.coefBps === 0 ? '0' : (s.coefBps / BPS).toFixed(2));
const STATE_KO = { active: '활성', hold: '보류', locked: '잠금' };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const short = (a) => (a ? a.slice(0, 4) + '…' + a.slice(-4) : '-');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shortLabel = (l) => String(l).replace('(가상)', '');

function log(text, kind = '', url = '') {
  const li = document.createElement('li');
  li.className = kind;
  const t = new Date().toLocaleTimeString('ko-KR', { hour12: false });
  li.innerHTML = `<time>${t}</time><span>${esc(text)}</span>` + (url ? ` <a href="${esc(url)}" target="_blank" rel="noopener">거래 보기</a>` : '');
  $('log').prepend(li);
  while ($('log').children.length > 40) $('log').lastChild.remove();
}

// 숫자가 바뀔 때 부드럽게 센다
function tween(el, from, to, fmt) {
  if (from == null || from === to || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(to); return; }
  const t0 = performance.now(); const d = 600;
  const stepF = (now) => {
    const k = Math.min(1, (now - t0) / d);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(Math.round(from + (to - from) * e));
    if (k < 1) requestAnimationFrame(stepF);
  };
  requestAnimationFrame(stepF);
}

// ───────── 고정 화면 ─────────
async function renderParams() {
  const h = await sha256(SCENARIO.contractText);
  const rows = [
    ['총 예산(선금)', won(SCENARIO.total)],
    ...SCENARIO.categories.map((c) => [`카테고리 · ${c.name}`, `${won(c.limit)} · ${c.evidence ? c.evidenceName + ' 필요' : '증빙 없이 가능'}`]),
    ['집행기간', `계약일부터 ${SCENARIO.periodDays}일`],
    ['계약서 해시', '0x' + hex(h).slice(0, 16) + '…'],
  ];
  $('params').innerHTML = rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('');
  $('payees').innerHTML = SCENARIO.payees.map((p) =>
    `<li><b>${esc(p.label)}</b><span>${esc(p.role)}</span><em class="${p.kyc ? 'ok' : 'wait'}">${p.kyc ? 'KYC 완료 → 화이트리스트' : '등록만, KYC 전'}</em></li>`).join('');
  $('fPayee').innerHTML = SCENARIO.payees.map((p) => `<option value="${p.key}">${esc(p.label)}</option>`).join('') +
    '<option value="__none">등록 안 된 지갑</option>';
  $('fCat').innerHTML = SCENARIO.categories.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join('') +
    '<option value="5">허용 안 된 카테고리(시험)</option>';
  $('fvPayees').innerHTML = SCENARIO.payees.map((p) => `<li data-key="${p.key}" class="${p.kyc ? '' : 'off'}">${esc(shortLabel(p.label))}</li>`).join('');
  $('roProgram').innerHTML = DEFAULT_PROGRAM_ID ? `<a href="${explorerAddr(DEFAULT_PROGRAM_ID)}" target="_blank" rel="noopener">${DEFAULT_PROGRAM_ID}</a>` : '배포 뒤 채워집니다';
  $('roVault').innerHTML = DEFAULT_VAULT ? `<a href="${explorerAddr(DEFAULT_VAULT)}" target="_blank" rel="noopener">${DEFAULT_VAULT}</a>` : '배포 뒤 채워집니다';
}

function renderScript() {
  $('script').innerHTML = SCRIPT.map((s, i) => {
    const r = ui.results[i];
    const tag = r ? `<em class="${r.cls}">${esc(r.tag)}</em>` : '';
    const cls = i === ui.step ? 'next' : i < ui.step ? 'done' : '';
    return `<li class="${cls}"><span>${esc(s.title)}</span>${tag}</li>`;
  }).join('');
  const done = ui.step >= SCRIPT.length;
  const ro = !!ui.engine.readonly;
  $('btnNext').textContent = done ? '시나리오를 마쳤습니다' : `다음 단계 실행 (${ui.step + 1}/${SCRIPT.length})`;
  $('btnNext').disabled = done || ui.busy || !ui.engine.ready || ro;
  $('btnAuto').disabled = done || !ui.engine.ready || ro;
  $('btnAuto').setAttribute('aria-pressed', String(ui.auto));
  $('btnAuto').textContent = ui.auto ? '자동 재생 멈춤' : '자동 재생';
  const nx = $('script').querySelector('li.next');
  if (nx && ui.step > 0) nx.parentElement.scrollTop = nx.offsetTop - nx.parentElement.offsetTop - 60;
}

function renderChecks() {
  const c = ui.check;
  if (!c) { $('checks').innerHTML = ''; return; }
  const failAt = c.reason === 0 ? -1 : c.reason - 1;
  $('checks').innerHTML = CHECKS.map((name, i) => {
    const cls = c.reason === 0 || i < failAt ? 'pass' : i === failAt ? 'fail' : 'skip';
    return `<span class="${cls}">${name}</span>`;
  }).join('');
}

function flowPulse(seg) {
  if (!seg) return;
  const li = $('fvPayees').querySelector(`li[data-key="${CSS.escape(seg.payeeKey || '')}"]`);
  if (!li) { $('fvVault').classList.remove('shake'); void $('fvVault').offsetWidth; $('fvVault').classList.add('shake'); return; }
  li.classList.remove('pay', 'deny');
  void li.offsetWidth;
  li.classList.add(seg.executed ? 'pay' : 'deny');
  const pop = document.createElement('span');
  pop.className = 'pop';
  pop.style.color = seg.executed ? '#1D3F8F' : '#B42318';
  pop.textContent = seg.executed ? '+' + won(seg.amount) : '✕ 거절';
  li.appendChild(pop);
  setTimeout(() => { pop.remove(); li.classList.remove('deny'); }, 1500);
}

// ───────── SEA 상태 ─────────
async function render() {
  let s = null;
  try { s = await ui.engine.read(); } catch (e) { log('상태 읽기 실패: ' + e.message, 'no'); }
  const ready = !!s;
  const ro = !!ui.engine.readonly;
  ['btnFree', 'opAnomaly', 'opHold', 'opActive', 'opLock'].forEach((id) => { $(id).disabled = !ready || ui.busy || ro; });
  $('btnSetup').disabled = ui.busy || ro || (ui.mode === 'devnet' && !ui.connected);
  $('setupDone').hidden = !ready;
  $('btnSetup').hidden = ready;
  if (ready && s.vault) $('setupDone').innerHTML = `✓ ${ro ? 'devnet SEA를 읽었습니다' : 'SEA 준비됨'} · <a href="${explorerAddr(s.vault)}" target="_blank" rel="noopener">SEA ${short(s.vault)}</a>`;
  else if (ready) $('setupDone').textContent = '✓ SEA 준비됨 · 선금 200억원 예치 · 협력사 4곳 화이트리스트';
  ['cardScript', 'cardFree', 'cardOps'].forEach((id) => { $(id).style.opacity = ro ? '.55' : ''; });
  renderScript();
  for (const id of ['lastResult', 'lastMirror']) {
    $(id).className = 'last' + (id === 'lastMirror' ? ' mirror' : '') + (ui.last ? ' ' + ui.last.cls : '');
    $(id).textContent = ui.last ? ui.last.text : '';
  }
  renderChecks();

  const badge = $('stBadge');
  const vault = $('fvVault');
  if (!ready) {
    badge.textContent = '준비 전'; badge.className = 'badge'; vault.className = 'fv-vault'; $('fvLabel').textContent = 'SEA';
    ['nTotal', 'nFunded', 'nExec', 'nBal', 'expo', 'ctrl'].forEach((id) => { $(id).textContent = '-'; });
    $('barCtrl').style.width = '0%'; $('barPart').style.width = '0%'; $('barCtrl').parentElement.classList.add('idle');
    $('cats').innerHTML = ''; $('segs').innerHTML = ''; $('audit').textContent = ''; $('opSeg').innerHTML = ''; $('byPayee').innerHTML = '';
    ui.prevExpo = null; ui.lastSegCount = 0;
    renderGuar(null);
    return;
  }
  badge.textContent = STATE_KO[s.state]; badge.className = 'badge ' + s.state;
  vault.className = 'fv-vault ' + s.state; $('fvLabel').textContent = 'SEA · ' + STATE_KO[s.state];
  $('barCtrl').parentElement.classList.remove('idle');
  $('nTotal').textContent = won(s.total);
  $('nFunded').textContent = won(s.funded);
  $('nExec').textContent = won(s.executed);
  $('nBal').textContent = won(s.balance);
  const expo = Math.max(0, s.total - s.controlled);
  tween($('expo'), ui.prevExpo, expo, won); ui.prevExpo = expo;
  $('ctrl').textContent = won(s.controlled);
  const full = s.segments.filter((x) => x.executed && x.coefBps === BPS).reduce((a, x) => a + x.contribution, 0);
  const part = s.controlled - full;
  $('barCtrl').style.width = (full / s.total * 100) + '%';
  $('barPart').style.width = (part / s.total * 100) + '%';
  $('barPart').style.left = (full / s.total * 100) + '%';

  $('cats').innerHTML = '<tr><th>카테고리</th><th>집행 / 한도</th><th>증빙</th></tr>' + s.categories.map((c) => {
    const pct = Math.min(100, c.spent / c.limit * 100);
    return `<tr><td>${esc(c.name)}</td><td><div class="mini"><i style="width:${pct}%"></i></div>${won(c.spent)} / ${won(c.limit)}</td><td>${c.evidence ? '필요' : '-'}</td></tr>`;
  }).join('');

  const fresh = s.segments.length > ui.lastSegCount ? s.segments.length - 1 : -1;
  $('segs').innerHTML = '<tr><th>#</th><th>받는 곳</th><th>카테고리 · 금액</th><th>증빙 참조값</th><th>판정</th><th>통제계수</th></tr>' +
    (s.segments.length ? s.segments.slice().reverse().map((x) => {
      const cat = s.categories[x.category] ? s.categories[x.category].name : `#${x.category}`;
      const res = x.executed ? '<em class="ok">지급</em>' : `<em class="no">거절</em><small>${esc(REASONS[x.reason] || '')}</small>`;
      const c = coefText(x);
      const cc = c === '1' ? 'c1' : c === '0.5' ? 'c5' : c === '0' ? 'c0' : '';
      const idx = x.segment ? `<a href="${explorerAddr(x.segment)}" target="_blank" rel="noopener">${x.index + 1}</a>` : x.index + 1;
      return `<tr class="${x.index === fresh ? 'new' : ''}"><td>${idx}</td><td>${esc(x.payeeLabel)}</td><td>${esc(cat)} · ${won(x.amount)}</td><td class="mono">${shortHex(x.evidence)}</td><td>${res}</td><td class="coef ${cc}">${c}</td></tr>`;
    }).join('') : '<tr><td colspan="6" class="empty">아직 지급 요청이 없습니다</td></tr>');
  ui.lastSegCount = s.segments.length;

  const auditOk = s.funded === s.executed + s.balance;
  $('audit').innerHTML = `감사 · 예치 ${won(s.funded)} = 집행 ${won(s.executed)} + SEA 잔액 ${won(s.balance)} <b class="${auditOk ? 'ok' : 'no'}">${auditOk ? '일치' : '불일치'}</b> · 거절 ${s.rejected}건`;

  const by = {};
  s.segments.forEach((x) => {
    const k = x.payeeLabel;
    by[k] = by[k] || { n: 0, sum: 0, rej: 0 };
    if (x.executed) { by[k].n += 1; by[k].sum += x.amount; } else by[k].rej += 1;
  });
  const keys = Object.keys(by);
  $('byPayee').innerHTML = keys.length ? '<tr><th>협력사</th><th>받은 대금</th><th>거절된 요청</th></tr>' +
    keys.map((k) => `<tr><td>${esc(k)}</td><td>${by[k].n}건 · ${won(by[k].sum)}</td><td>${by[k].rej}건</td></tr>`).join('') : '';

  const opts = s.segments.filter((x) => x.executed).map((x) =>
    `<option value="${x.index}">#${x.index + 1} ${esc(x.payeeLabel)} · ${won(x.amount)} · 통제계수 ${coefText(x)}</option>`);
  const prev = $('opSeg').value;
  $('opSeg').innerHTML = '<option value="">(구간 지정 없음)</option>' + opts.join('');
  if ([...$('opSeg').options].some((o) => o.value === prev)) $('opSeg').value = prev;
  if (!ro) {
    $('opActive').disabled = $('opActive').disabled || s.state !== 'hold';
    $('opHold').disabled = $('opHold').disabled || s.state !== 'active';
    $('opLock').disabled = $('opLock').disabled || s.state === 'locked';
  }
  renderGuar(s);
  if (ui.pulse && !ui.busy) { const p = ui.pulse; ui.pulse = null; requestAnimationFrame(() => flowPulse(p)); }
}

function renderGuar(s) {
  const R = ui.R;
  $('rVal').textContent = R.toFixed(2);
  $('limVal').textContent = ui.limit + '억원';
  if (!s) { ['gExpo', 'gRwe', 'gRate'].forEach((id) => { $(id).textContent = '-'; }); $('gVerdict').className = 'verdict'; $('gVerdict').textContent = 'SEA를 준비하면 판정이 나옵니다'; return; }
  let expo = Math.max(0, s.total - s.controlled);
  if (ui.rho) expo += Math.round(s.controlled * (1 - RHO));
  const rwe = Math.round(expo * R);
  $('gExpo').textContent = won(expo);
  $('gRwe').textContent = won(rwe);
  const ok = rwe <= ui.limit * EOK;
  $('gRate').textContent = ok ? (0.5 * (1 + R)).toFixed(2) + '%' : '—';
  $('gVerdict').className = 'verdict ' + (ok ? 'ok' : 'no');
  $('gVerdict').textContent = ok
    ? `인수 · 위험가중 노출 ${won(rwe)}이 내부 한도 ${ui.limit}억원 이내 · ${R <= 0.3 ? '무담보 또는 저담보' : '고담보 또는 추가담보'}`
    : `거절 · 위험가중 노출 ${won(rwe)}이 내부 한도 ${ui.limit}억원을 넘습니다`;
}

// ───────── 동작 ─────────
async function guard(fn) {
  if (ui.busy) return false;
  ui.busy = true; await render();
  let ok = true;
  try { await fn(); } catch (e) {
    ok = false;
    let m = (e && e.message) || String(e);
    if (/Failed to fetch|NetworkError|Content Security Policy|Load failed/i.test(m)) m = '이 화면에서는 devnet에 연결하지 못했습니다(네트워크 차단). 공개 데모 주소에서 열어 주세요';
    log(m, 'no'); ui.last = { cls: 'no', text: '오류 · ' + m }; ui.check = null;
  }
  ui.busy = false; await render();
  return ok;
}

function findSeg(s, key) {
  const c = s.segments.filter((x) => x.payeeKey === key && x.executed && x.coefBps > 0);
  return c.length ? c[c.length - 1].index : null;
}

async function evidenceFor(step) {
  if (step.evidence !== 'doc') return new Uint8Array(32);
  const p = SCENARIO.payees.find((x) => x.key === step.payee);
  return sha256(evidenceText(step, p ? p.label : ''));
}

async function doRequest(req, title) {
  const before = await ui.engine.read();
  const n = before.segments.length;
  await ui.engine.request(req);
  const after = await ui.engine.read();
  const seg = after.segments.find((x) => x.index === n) || after.segments[after.segments.length - 1];
  const ok = seg && seg.executed;
  const reason = seg ? REASONS[seg.reason] : '';
  const extra = seg && seg.reason === 1 ? ` (${STATE_KO[before.state]})` : '';
  ui.check = seg ? { reason: seg.reason } : null;
  ui.last = { cls: ok ? 'ok' : 'no', text: `${title} → ${ok ? '지급' : '거절'} · ${reason}${extra} · 위험노출액 ${won(Math.max(0, after.total - after.controlled))}` };
  log(ui.last.text, ok ? 'ok' : 'no');
  ui.pulse = seg;
  return { cls: ok ? 'ok' : 'no', tag: ok ? '지급' : '거절' };
}

async function runStep() {
  const step = SCRIPT[ui.step];
  if (!step) return;
  const s = await ui.engine.read();
  let res;
  if (step.type === 'request') {
    res = await doRequest({ payee: step.payee, category: step.category, amount: step.amount, evidence: await evidenceFor(step) }, step.title);
  } else if (step.type === 'anomaly') {
    const i = findSeg(s, step.target);
    if (i == null) throw new Error('이상신호를 표시할 정상 집행 구간이 없습니다');
    await ui.engine.flagAnomaly(i);
    const a = await ui.engine.read();
    ui.check = null;
    ui.last = { cls: 'warn', text: `#${i + 1} 구간 통제계수 1 → 0.5 · 위험노출액 ${won(a.total - a.controlled)}` };
    log(ui.last.text, 'warn');
    res = { cls: 'warn', tag: '0.5' };
  } else if (step.type === 'state') {
    const i = step.target ? findSeg(s, step.target) : null;
    await ui.engine.setState(step.state, i);
    const a = await ui.engine.read();
    const why = i != null ? ` · 사유 구간 #${i + 1} 통제계수 0` : '';
    ui.check = null;
    ui.last = { cls: step.state === 'active' ? 'ok' : 'warn', text: `SEA ${STATE_KO[s.state]} → ${STATE_KO[step.state]}${why} · 위험노출액 ${won(Math.max(0, a.total - a.controlled))}` };
    log(ui.last.text, ui.last.cls);
    res = { cls: ui.last.cls, tag: STATE_KO[step.state] };
  }
  ui.results[ui.step] = res;
  ui.step += 1;
}

async function setup() {
  ui.step = 0; ui.results = []; ui.last = null; ui.check = null;
  await ui.engine.setup((m) => log(m));
  ui.last = { cls: 'ok', text: 'SEA 생성 · 선금 200억원 예치 · 협력사 4곳 화이트리스트 등록 완료 · 위험노출액 200억원' };
  log(ui.last.text, 'ok');
}

async function autoplay() {
  ui.auto = !ui.auto;
  renderScript();
  while (ui.auto && ui.step < SCRIPT.length) {
    const ok = await guard(runStep);
    if (!ok) break;
    await sleep(ui.mode === 'sim' ? 1500 : 400);
  }
  ui.auto = false;
  renderScript();
}

function resetView() {
  ui.step = 0; ui.results = []; ui.last = null; ui.check = null; ui.auto = false; ui.prevExpo = null; ui.lastSegCount = 0;
}

function switchMode(mode) {
  if (ui.busy) return;
  ui.mode = mode;
  document.querySelectorAll('.mode button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  $('devnetCard').hidden = mode !== 'devnet';
  $('modeNote').textContent = mode === 'devnet'
    ? 'Solana devnet: 배포한 SEA 프로그램을 실제로 읽고 호출합니다. 모든 판정은 체인 위의 프로그램이 합니다.'
    : '시뮬레이션: 지갑 없이 SEA 프로그램과 같은 규칙으로 브라우저에서 재현합니다.';
  resetView();
  if (mode === 'sim') ui.engine = createSimEngine();
  else switchDv(ui.dv);
  render();
}

function switchDv(dv) {
  ui.dv = dv;
  $('dvTabRead').setAttribute('aria-pressed', String(dv === 'read'));
  $('dvTabRun').setAttribute('aria-pressed', String(dv === 'run'));
  $('dvRead').hidden = dv !== 'read';
  $('dvRun').hidden = dv !== 'run';
  resetView();
  if (dv === 'read') ui.engine = { kind: 'devnet-read', readonly: true, ready: false, read: async () => null };
  else buildChain();
}

function buildChain() {
  const pid = $('programId').value.trim();
  if (!pid || !ui.wallet) { ui.engine = { kind: 'devnet', ready: false, read: async () => null, connect: null }; return; }
  try {
    ui.engine = createChainEngine({ programId: pid, wallet: ui.wallet, log: ({ label, url }) => log(`${label} 거래 확정`, 'ok', url) });
  } catch (e) { log('프로그램 주소가 올바르지 않습니다', 'no'); ui.engine = { kind: 'devnet', ready: false, read: async () => null }; }
}

async function useWallet(w) {
  if (!w) throw new Error('Phantom 같은 솔라나 지갑 확장 프로그램을 찾지 못했습니다. 데모 지갑을 쓰셔도 됩니다');
  if (!$('programId').value.trim()) throw new Error('프로그램 주소(Program ID)를 먼저 넣어 주세요');
  ui.wallet = w;
  buildChain();
  const addr = await ui.engine.connect();
  ui.connected = true;
  $('walletAddr').textContent = short(addr);
  $('walletAddr').title = addr;
  $('solBal').textContent = (await ui.engine.balance()).toFixed(3) + ' SOL';
  log(`${w.isBurner ? '데모 지갑' : '지갑'} 연결 · ${addr}`, 'ok');
}

function bind() {
  document.querySelectorAll('.mode button').forEach((b) => b.addEventListener('click', () => switchMode(b.dataset.mode)));
  $('btnSetup').addEventListener('click', () => guard(setup));
  $('btnNext').addEventListener('click', () => guard(runStep));
  $('btnAuto').addEventListener('click', () => autoplay());
  $('btnRestart').addEventListener('click', () => guard(async () => {
    ui.auto = false;
    if (ui.engine.reset) ui.engine.reset();
    if (ui.mode === 'devnet') buildChain();
    resetView();
    if (ui.mode === 'sim') await setup();
  }));
  $('btnFree').addEventListener('click', () => guard(async () => {
    const key = $('fPayee').value;
    const cat = Number($('fCat').value);
    const amt = Math.round(Number($('fAmt').value) * EOK);
    if (!(amt > 0)) throw new Error('금액을 넣어 주세요');
    let ev = new Uint8Array(32);
    const mode = document.querySelector('input[name="fEv"]:checked').value;
    if (mode === 'sample') ev = await sha256(`예시 확인서 | ${key} | ${cat} | ${amt} | ${Date.now()}`);
    if (mode === 'file') {
      const f = $('fFile').files[0];
      if (!f) throw new Error('증빙 파일을 골라 주세요');
      ev = await sha256(new Uint8Array(await f.arrayBuffer()));
    }
    const label = key === '__none' ? '등록 안 된 지갑' : (SCENARIO.payees.find((p) => p.key === key) || {}).label;
    const catName = (SCENARIO.categories[cat] || { name: '허용 안 된 카테고리' }).name;
    await doRequest({ payee: key, category: cat, amount: amt, evidence: ev }, `직접 요청 · ${label} · ${catName} ${won(amt)}`);
  }));
  $('fFile').addEventListener('change', () => { const r = document.querySelector('input[name="fEv"][value="file"]'); if (r) r.checked = true; });
  const segOrNull = () => ($('opSeg').value === '' ? null : Number($('opSeg').value));
  $('opAnomaly').addEventListener('click', () => guard(async () => {
    const i = segOrNull(); if (i == null) throw new Error('이상신호를 표시할 구간을 고르세요');
    await ui.engine.flagAnomaly(i);
    const a = await ui.engine.read();
    ui.check = null;
    ui.last = { cls: 'warn', text: `#${i + 1} 구간 통제계수 → 0.5 · 위험노출액 ${won(a.total - a.controlled)}` }; log(ui.last.text, 'warn');
  }));
  const st = (state) => () => guard(async () => {
    const i = state === 'active' ? null : segOrNull();
    const b = await ui.engine.read();
    await ui.engine.setState(state, i);
    const a = await ui.engine.read();
    ui.check = null;
    ui.last = { cls: state === 'active' ? 'ok' : 'warn', text: `SEA ${STATE_KO[b.state]} → ${STATE_KO[state]}${i != null ? ` · 사유 구간 #${i + 1} 통제계수 0` : ''} · 위험노출액 ${won(a.total - a.controlled)}` };
    log(ui.last.text, ui.last.cls);
  });
  $('opHold').addEventListener('click', st('hold'));
  $('opActive').addEventListener('click', st('active'));
  $('opLock').addEventListener('click', st('locked'));
  $('rSlider').addEventListener('input', (e) => { ui.R = Number(e.target.value); render(); });
  $('limSlider').addEventListener('input', (e) => { ui.limit = Number(e.target.value); render(); });
  $('rhoToggle').addEventListener('change', (e) => { ui.rho = e.target.checked; render(); });

  // devnet
  $('dvTabRead').addEventListener('click', () => { if (!ui.busy) { switchDv('read'); render(); } });
  $('dvTabRun').addEventListener('click', () => { if (!ui.busy) { switchDv('run'); render(); } });
  $('btnReadChain').addEventListener('click', () => guard(async () => {
    if (!DEFAULT_PROGRAM_ID || !DEFAULT_VAULT) throw new Error('아직 devnet 기록이 연결되지 않았습니다');
    ui.engine = createReadonlyEngine({ programId: DEFAULT_PROGRAM_ID, vault: DEFAULT_VAULT });
    const s = await ui.engine.read();
    if (!s) throw new Error('devnet에서 SEA를 찾지 못했습니다');
    ui.check = null;
    ui.last = { cls: 'ok', text: `devnet SEA를 읽었습니다 · 지급구간 ${s.segments.length}건 · SEA ${STATE_KO[s.state]} · 위험노출액 ${won(Math.max(0, s.total - s.controlled))}` };
    log(ui.last.text, 'ok', explorerAddr(s.vault));
  }));
  let saved = DEFAULT_PROGRAM_ID;
  try { saved = localStorage.getItem(PID_KEY) || DEFAULT_PROGRAM_ID; } catch { /* 저장 불가 */ }
  $('programId').value = saved;
  $('programId').addEventListener('change', () => {
    try { localStorage.setItem(PID_KEY, $('programId').value.trim()); } catch { /* 저장 불가 */ }
    if (ui.mode === 'devnet' && ui.dv === 'run') { buildChain(); render(); }
  });
  $('btnWalletInjected').addEventListener('click', () => guard(() => useWallet(injectedWallet())));
  $('btnWalletBurner').addEventListener('click', () => guard(() => useWallet(burnerWallet())));
  $('btnCopyAddr').addEventListener('click', async () => {
    const a = $('walletAddr').title;
    if (!a) return;
    try { await navigator.clipboard.writeText(a); log('주소를 복사했습니다', 'ok'); } catch { log('복사가 막혀 있습니다. 주소: ' + a, 'warn'); }
  });
  $('btnBal').addEventListener('click', () => guard(async () => {
    if (!ui.connected) throw new Error('지갑을 먼저 연결하세요');
    $('solBal').textContent = (await ui.engine.balance()).toFixed(3) + ' SOL';
  }));
}

async function main() {
  await renderParams();
  bind();
  await render();
}
main();
