// 시뮬레이션 엔진: SEA 프로그램(lib.rs)과 같은 규칙을 브라우저 안에서 재현한다.
import { SCENARIO, BPS, PARTIAL_BPS } from './scenario.js';

export function evaluate(r) {
  if (r.state !== 'active') return 1;
  if (r.now < r.startTs || r.now > r.endTs) return 2;
  if (!r.payeeOk) return 3;
  if (r.category >= r.categories.length) return 4;
  const c = r.categories[r.category];
  if (c.spent + r.amount > c.limit) return 5;
  if (c.evidence && r.evidence.every((b) => b === 0)) return 6;
  if (r.balance < r.amount) return 7;
  return 0;
}
export const contribution = (amount, bps) => Math.floor((amount * bps) / BPS);
export const exposure = (total, controlled) => Math.max(0, total - controlled);

export function createSimEngine() {
  let v = null;
  return {
    kind: 'sim',
    get ready() { return !!v; },
    reset() { v = null; },
    async setup() {
      const now = Math.floor(Date.now() / 1000);
      v = {
        state: 'active', total: SCENARIO.total, funded: 0, executed: 0, controlled: 0,
        balance: 0, startTs: now - 86400, endTs: now + SCENARIO.periodDays * 86400,
        categories: SCENARIO.categories.map((c) => ({ name: c.name, limit: c.limit, spent: 0, evidence: c.evidence })),
        payees: SCENARIO.payees.map((p) => ({ ...p })), segments: [], rejected: 0,
      };
      v.funded = SCENARIO.total; // 발주자 예치
      v.balance = SCENARIO.total;
    },
    async request(req) {
      const payee = v.payees.find((p) => p.key === req.payee);
      const code = evaluate({
        state: v.state, now: Math.floor(Date.now() / 1000), startTs: v.startTs, endTs: v.endTs,
        payeeOk: !!(payee && payee.kyc), categories: v.categories, category: req.category,
        amount: req.amount, evidence: Array.from(req.evidence), balance: v.balance,
      });
      const ok = code === 0;
      const contrib = ok ? contribution(req.amount, BPS) : 0;
      if (ok) {
        v.balance -= req.amount;
        v.categories[req.category].spent += req.amount;
        v.executed += req.amount;
        v.controlled += contrib;
      } else v.rejected += 1;
      v.segments.push({
        index: v.segments.length, payeeKey: payee ? payee.key : null,
        payeeLabel: payee ? payee.label : '등록 안 된 지갑', category: req.category, amount: req.amount,
        evidence: Uint8Array.from(req.evidence), executed: ok, reason: code,
        coefBps: ok ? BPS : 0, contribution: contrib, ts: Math.floor(Date.now() / 1000),
      });
    },
    async flagAnomaly(i) {
      const s = v.segments[i];
      if (!s || !s.executed || s.coefBps !== BPS) throw new Error('정상 집행된 구간에만 이상신호를 표시할 수 있습니다');
      const nc = contribution(s.amount, PARTIAL_BPS);
      v.controlled = v.controlled - s.contribution + nc;
      s.contribution = nc; s.coefBps = PARTIAL_BPS;
    },
    async setState(state, i) {
      if (v.state === 'locked') throw new Error('SEA가 잠겨 있습니다');
      if (v.state === state) throw new Error('이미 같은 상태입니다');
      if (i != null) {
        if (state === 'active') throw new Error('활성으로 되돌릴 때는 사유 구간을 지정할 수 없습니다');
        const s = v.segments[i];
        if (s && s.executed && s.coefBps > 0) {
          v.controlled -= s.contribution; s.contribution = 0; s.coefBps = 0;
        }
      }
      v.state = state;
    },
    async read() {
      if (!v) return null;
      return {
        state: v.state, total: v.total, funded: v.funded, executed: v.executed, controlled: v.controlled,
        balance: v.balance, categories: v.categories.map((c) => ({ ...c })), rejected: v.rejected,
        segments: v.segments.map((s) => ({ ...s })), payees: v.payees.map((p) => ({ ...p })),
      };
    },
  };
}
