// devnet에서 가져온 계정 원본(base64)으로 readVaultState를 돌려 본다.
// 사용: node test/readcheck.mjs dump.json
import fs from 'fs';
import { PublicKey } from '@solana/web3.js';
import { readVaultState } from '../src/chain.js';

const dump = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const acc = dump.accounts; // { pubkey: base64 | null }
const conn = {
  async getAccountInfo(pk) { const b = acc[pk.toBase58()]; return b ? { data: Buffer.from(b, 'base64') } : null; },
  async getMultipleAccountsInfo(pks) { return pks.map((pk) => { const b = acc[pk.toBase58()]; return b ? { data: Buffer.from(b, 'base64') } : null; }); },
  async getTokenAccountBalance() { return { value: { amount: String(dump.vaultTokenAmount) } }; },
};
const s = await readVaultState(conn, dump.programId, dump.vault);
const EOK = 1e8;
console.log(JSON.stringify({
  state: s.state, total: s.total / EOK, funded: s.funded / EOK, executed: s.executed / EOK, controlled: s.controlled / EOK,
  exposure: (s.total - s.controlled) / EOK, balance: s.balance / EOK, rejected: s.rejected,
  categories: s.categories.map((c) => [c.name, c.spent / EOK, c.limit / EOK, c.evidence]),
  segments: s.segments.map((x) => [x.index + 1, x.payeeLabel, x.category, x.amount / EOK, x.executed ? '지급' : '거절', x.reason, x.coefBps]),
}, null, 1));
