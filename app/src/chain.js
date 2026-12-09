// devnet 엔진: SEA 프로그램 명령을 직접 인코딩해 보낸다(IDL 불필요).
import {
  Connection, PublicKey, Keypair, Transaction, TransactionInstruction,
  SystemProgram, SYSVAR_RENT_PUBKEY, LAMPORTS_PER_SOL, clusterApiUrl,
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID, MINT_SIZE, getMinimumBalanceForRentExemptMint,
  createInitializeMint2Instruction, getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction, createMintToInstruction,
} from '@solana/spl-token';
import { Buffer } from 'buffer';
import { SCENARIO, MAX_CATEGORIES } from './scenario.js';

const DISC = {
  create_vault: [29, 237, 247, 208, 193, 82, 54, 135],
  fund: [218, 188, 111, 221, 152, 113, 174, 7],
  register_payee: [235, 232, 8, 70, 208, 236, 186, 182],
  approve_kyc: [11, 216, 190, 26, 72, 228, 211, 85],
  request_payment: [200, 214, 181, 94, 178, 84, 71, 247],
  set_state: [65, 69, 101, 248, 20, 15, 200, 53],
  flag_anomaly: [68, 143, 81, 223, 176, 220, 47, 52],
};
export const ACC_DISC = {
  Vault: [211, 8, 232, 43, 2, 152, 117, 119],
  Payee: [55, 185, 7, 92, 94, 200, 10, 246],
  Segment: [63, 68, 190, 21, 215, 228, 23, 10],
};
const STATES = ['active', 'hold', 'locked'];

// ───────── 직렬화 ─────────
class W {
  constructor() { this.parts = []; }
  bytes(a) { this.parts.push(Buffer.from(a)); return this; }
  u8(n) { const b = Buffer.alloc(1); b.writeUInt8(n); return this.bytes(b); }
  bool(v) { return this.u8(v ? 1 : 0); }
  u32(n) { const b = Buffer.alloc(4); b.writeUInt32LE(n); return this.bytes(b); }
  u64(n) { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return this.bytes(b); }
  i64(n) { const b = Buffer.alloc(8); b.writeBigInt64LE(BigInt(n)); return this.bytes(b); }
  fixed(arr, len) {
    const b = Buffer.alloc(len);
    Buffer.from(arr).copy(b, 0, 0, Math.min(len, arr.length));
    return this.bytes(b);
  }
  done() { return Buffer.concat(this.parts); }
}

// UTF-8로 자르되 글자 중간에서 끊지 않는다.
export function utf8Fixed(str, len) {
  const enc = new TextEncoder();
  let out = new Uint8Array(0);
  for (const ch of str) {
    const next = enc.encode(out.length ? new TextDecoder().decode(out) + ch : ch);
    if (next.length > len) break;
    out = next;
  }
  const b = new Uint8Array(len);
  b.set(out);
  return b;
}
export function utf8Read(bytes) {
  let end = bytes.length;
  while (end > 0 && bytes[end - 1] === 0) end--;
  return new TextDecoder().decode(bytes.slice(0, end));
}

export const enc = {
  createVault({ vaultId, contractHash, total, startTs, endTs, categories }) {
    const w = new W().bytes(DISC.create_vault).u64(vaultId).fixed(contractHash, 32)
      .u64(total).i64(startTs).i64(endTs).u32(categories.length);
    for (const c of categories) w.fixed(utf8Fixed(c.name, 16), 16).u64(c.limit).bool(c.evidence);
    return w.done();
  },
  fund(amount) { return new W().bytes(DISC.fund).u64(amount).done(); },
  registerPayee(label) { return new W().bytes(DISC.register_payee).fixed(utf8Fixed(label, 24), 24).done(); },
  approveKyc() { return Buffer.from(DISC.approve_kyc); },
  requestPayment(category, amount, evidence) {
    return new W().bytes(DISC.request_payment).u8(category).u64(amount).fixed(evidence, 32).done();
  },
  setState(state) { return new W().bytes(DISC.set_state).u8(STATES.indexOf(state)).done(); },
  flagAnomaly() { return Buffer.from(DISC.flag_anomaly); },
};

// ───────── 역직렬화 ─────────
class R {
  constructor(buf, off = 8) { this.b = Buffer.from(buf); this.o = off; }
  pk() { const v = new PublicKey(this.b.subarray(this.o, this.o + 32)); this.o += 32; return v; }
  raw(n) { const v = this.b.subarray(this.o, this.o + n); this.o += n; return Uint8Array.from(v); }
  u8() { return this.b.readUInt8(this.o++); }
  bool() { return this.u8() !== 0; }
  u16() { const v = this.b.readUInt16LE(this.o); this.o += 2; return v; }
  u32() { const v = this.b.readUInt32LE(this.o); this.o += 4; return v; }
  u64() { const v = this.b.readBigUInt64LE(this.o); this.o += 8; return Number(v); }
  i64() { const v = this.b.readBigInt64LE(this.o); this.o += 8; return Number(v); }
}
function checkDisc(data, name) {
  const d = ACC_DISC[name];
  for (let i = 0; i < 8; i++) if (data[i] !== d[i]) throw new Error(name + ' 계정 형식이 아닙니다');
}
export const dec = {
  vault(data) {
    checkDisc(data, 'Vault');
    const r = new R(data);
    const v = {
      owner: r.pk(), contractor: r.pk(), operator: r.pk(), mint: r.pk(),
      vaultId: r.u64(), contractHash: r.raw(32), total: r.u64(), funded: r.u64(),
      executed: r.u64(), controlled: r.u64(), startTs: r.i64(), endTs: r.i64(),
      state: STATES[r.u8()], categoryCount: r.u8(), categories: [],
    };
    const cats = [];
    for (let i = 0; i < MAX_CATEGORIES; i++) {
      cats.push({ name: utf8Read(r.raw(16)), limit: r.u64(), spent: r.u64(), evidence: r.bool() });
    }
    v.categories = cats.slice(0, v.categoryCount);
    v.segmentCount = r.u32(); v.rejectedCount = r.u32(); v.bump = r.u8(); v.tokenBump = r.u8();
    return v;
  },
  payee(data) {
    checkDisc(data, 'Payee');
    const r = new R(data);
    return { vault: r.pk(), wallet: r.pk(), label: utf8Read(r.raw(24)), kyc: r.bool(), bump: r.u8() };
  },
  segment(data) {
    checkDisc(data, 'Segment');
    const r = new R(data);
    return {
      vault: r.pk(), index: r.u32(), payee: r.pk(), category: r.u8(), amount: r.u64(),
      evidence: r.raw(32), ts: r.i64(), executed: r.bool(), reason: r.u8(), coefBps: r.u16(),
      contribution: r.u64(), bump: r.u8(),
    };
  },
};

// ───────── 주소 ─────────
export function vaultAddress(programId, owner, vaultId) {
  const idb = Buffer.alloc(8); idb.writeBigUInt64LE(BigInt(vaultId));
  return PublicKey.findProgramAddressSync([Buffer.from('vault'), new PublicKey(owner).toBuffer(), idb], new PublicKey(programId))[0];
}
export function pdas(programId, owner, vaultId) {
  return pdasFromVault(programId, vaultAddress(programId, owner, vaultId));
}
export function pdasFromVault(programId, vaultKey) {
  const pid = new PublicKey(programId);
  const vault = new PublicKey(vaultKey);
  const [vaultToken] = PublicKey.findProgramAddressSync([Buffer.from('vault_token'), vault.toBuffer()], pid);
  const payee = (wallet) => PublicKey.findProgramAddressSync([Buffer.from('payee'), vault.toBuffer(), new PublicKey(wallet).toBuffer()], pid)[0];
  const segment = (i) => {
    const b = Buffer.alloc(4); b.writeUInt32LE(i);
    return PublicKey.findProgramAddressSync([Buffer.from('segment'), vault.toBuffer(), b], pid)[0];
  };
  return { pid, vault, vaultToken, payee, segment };
}

// ───────── 명령 ─────────
const m = (pubkey, isSigner, isWritable) => ({ pubkey, isSigner, isWritable });

export function ixCreateVault(p, { owner, contractor, operator, mint }, args) {
  return new TransactionInstruction({
    programId: p.pid,
    keys: [m(owner, true, true), m(contractor, false, false), m(operator, false, false), m(mint, false, false),
      m(p.vault, false, true), m(p.vaultToken, false, true), m(SystemProgram.programId, false, false),
      m(TOKEN_PROGRAM_ID, false, false), m(SYSVAR_RENT_PUBKEY, false, false)],
    data: enc.createVault(args),
  });
}
export function ixFund(p, owner, ownerToken, amount) {
  return new TransactionInstruction({
    programId: p.pid,
    keys: [m(owner, true, true), m(p.vault, false, true), m(ownerToken, false, true), m(p.vaultToken, false, true), m(TOKEN_PROGRAM_ID, false, false)],
    data: enc.fund(amount),
  });
}
export function ixRegisterPayee(p, contractor, wallet, label) {
  return new TransactionInstruction({
    programId: p.pid,
    keys: [m(contractor, true, true), m(p.vault, false, false), m(wallet, false, false), m(p.payee(wallet), false, true), m(SystemProgram.programId, false, false)],
    data: enc.registerPayee(label),
  });
}
export function ixApproveKyc(p, operator, wallet) {
  return new TransactionInstruction({
    programId: p.pid,
    keys: [m(operator, true, false), m(p.vault, false, false), m(p.payee(wallet), false, true)],
    data: enc.approveKyc(),
  });
}
export function ixRequestPayment(p, contractor, wallet, payeeToken, segIndex, category, amount, evidence) {
  return new TransactionInstruction({
    programId: p.pid,
    keys: [m(contractor, true, true), m(p.vault, false, true), m(p.vaultToken, false, true), m(wallet, false, false),
      m(p.payee(wallet), false, false), m(payeeToken, false, true), m(p.segment(segIndex), false, true),
      m(TOKEN_PROGRAM_ID, false, false), m(SystemProgram.programId, false, false)],
    data: enc.requestPayment(category, amount, evidence),
  });
}
export function ixSetState(p, operator, state, segIndex) {
  const seg = segIndex == null ? m(p.pid, false, false) : m(p.segment(segIndex), false, true);
  return new TransactionInstruction({
    programId: p.pid,
    keys: [m(operator, true, false), m(p.vault, false, true), seg],
    data: enc.setState(state),
  });
}
export function ixFlagAnomaly(p, operator, segIndex) {
  return new TransactionInstruction({
    programId: p.pid,
    keys: [m(operator, true, false), m(p.vault, false, true), m(p.segment(segIndex), false, true)],
    data: enc.flagAnomaly(),
  });
}

// 명령을 거래 크기 한도(1232바이트) 안에서 묶는다.
export function pack(ixs, feePayer, blockhash, extraSigners = []) {
  const txs = [];
  let cur = new Transaction({ feePayer, recentBlockhash: blockhash });
  const size = (tx) => {
    try { return tx.serialize({ requireAllSignatures: false, verifySignatures: false }).length; } catch { return 9999; }
  };
  for (const ix of ixs) {
    const trial = new Transaction({ feePayer, recentBlockhash: blockhash });
    cur.instructions.forEach((x) => trial.add(x));
    trial.add(ix);
    if (cur.instructions.length && size(trial) > 1232) {
      txs.push(cur);
      cur = new Transaction({ feePayer, recentBlockhash: blockhash });
    }
    cur.add(ix);
  }
  if (cur.instructions.length) txs.push(cur);
  // 민트 키 같은 추가 서명자는 그 키가 들어간 거래에만 서명한다.
  for (const tx of txs) {
    const need = extraSigners.filter((k) => tx.instructions.some((ix) => ix.keys.some((x) => x.isSigner && x.pubkey.equals(k.publicKey))));
    if (need.length) tx.partialSign(...need);
  }
  return txs;
}

// ───────── devnet 엔진 ─────────
const LS = 'gai_demo_devnet_v2';
const BURNER = 'gai_demo_burner_v1';
function load() { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch { return null; } }
function save(v) { try { localStorage.setItem(LS, JSON.stringify(v)); } catch { /* 저장 불가 환경 */ } }
export const FAUCET_URL = 'https://faucet.solana.com';
export const explorerTx = (sig) => `https://explorer.solana.com/tx/${sig}?cluster=devnet`;
export const explorerAddr = (a) => `https://explorer.solana.com/address/${a}?cluster=devnet`;
export const devnet = () => new Connection(clusterApiUrl('devnet'), 'confirmed');

export function injectedWallet() {
  const w = window;
  return (w.phantom && w.phantom.solana) || w.solflare || w.backpack || w.solana || null;
}

// 데모 지갑: 브라우저 안에 devnet 전용 키를 만든다(가치 없는 테스트용).
export function burnerWallet() {
  let kp = null;
  try {
    const raw = localStorage.getItem(BURNER);
    if (raw) kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw)));
  } catch { kp = null; }
  if (!kp) {
    kp = Keypair.generate();
    try { localStorage.setItem(BURNER, JSON.stringify(Array.from(kp.secretKey))); } catch { /* 저장 불가 */ }
  }
  return {
    isBurner: true,
    publicKey: kp.publicKey,
    async connect() { return { publicKey: kp.publicKey }; },
    async signTransaction(tx) { tx.partialSign(kp); return tx; },
    async signAllTransactions(txs) { txs.forEach((t) => t.partialSign(kp)); return txs; },
  };
}

// SEA 계정과 지급구간을 읽어 화면 상태로 바꾼다. 협력사 이름은 체인의 화이트리스트 기록에서 읽는다.
export async function readVaultState(conn, programId, vaultKey, knownPayees = null) {
  const p = pdasFromVault(programId, vaultKey);
  const info = await conn.getAccountInfo(p.vault);
  if (!info) return null;
  const v = dec.vault(info.data);
  const bal = await conn.getTokenAccountBalance(p.vaultToken);
  const segKeys = [];
  for (let i = 0; i < v.segmentCount; i++) segKeys.push(p.segment(i));
  const segs = [];
  for (let i = 0; i < segKeys.length; i += 100) {
    const infos = await conn.getMultipleAccountsInfo(segKeys.slice(i, i + 100));
    infos.forEach((x) => x && segs.push(dec.segment(x.data)));
  }
  const wallets = [...new Set(segs.map((s) => s.payee.toBase58()).concat((knownPayees || []).map((x) => x.wallet)))];
  const labels = {};
  (knownPayees || []).forEach((x) => { labels[x.wallet] = { key: x.key, label: x.label, kyc: x.kyc }; });
  const missing = wallets.filter((w) => !labels[w]);
  if (missing.length) {
    const infos = await conn.getMultipleAccountsInfo(missing.map((w) => p.payee(w)));
    infos.forEach((x, k) => {
      if (x) { try { const d = dec.payee(x.data); labels[missing[k]] = { key: missing[k], label: d.label, kyc: d.kyc }; } catch { /* 형식 아님 */ } }
    });
  }
  return {
    state: v.state, total: v.total, funded: v.funded, executed: v.executed, controlled: v.controlled,
    balance: Number(bal.value.amount), categories: v.categories, rejected: v.rejectedCount,
    contractHash: v.contractHash, vault: p.vault.toBase58(), mint: v.mint.toBase58(), programId,
    segments: segs.map((s) => {
      const w = s.payee.toBase58();
      const L = labels[w] || {};
      return {
        index: s.index, payeeKey: L.key || w, payeeLabel: L.label || '등록 안 된 지갑',
        category: s.category, amount: s.amount, evidence: s.evidence, executed: s.executed,
        reason: s.reason, coefBps: s.coefBps, contribution: s.contribution, ts: s.ts,
        segment: p.segment(s.index).toBase58(),
      };
    }),
    payees: (knownPayees || Object.entries(labels).map(([w, L]) => ({ key: L.key, label: L.label, kyc: L.kyc, wallet: w }))),
  };
}

// 지갑 없이 체인 기록만 읽는 엔진
export function createReadonlyEngine({ programId, vault }) {
  const conn = devnet();
  return {
    kind: 'devnet-read', readonly: true, ready: true,
    async read() { return readVaultState(conn, programId, vault); },
  };
}

export function createChainEngine({ programId, log, wallet }) {
  const conn = devnet();
  const provider = wallet;
  let me = null;
  let st = load();
  if (st && st.programId !== programId) st = null;

  async function connect() {
    if (!provider) throw new Error('지갑이 없습니다');
    const res = await provider.connect();
    me = new PublicKey((res && res.publicKey) || provider.publicKey);
    if (st && st.owner !== me.toBase58()) st = null;
    return me;
  }
  async function sendAll(ixs, extra = [], label = '') {
    const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash('confirmed');
    const txs = pack(ixs, me, blockhash, extra);
    const signed = txs.length > 1 && provider.signAllTransactions
      ? await provider.signAllTransactions(txs)
      : await Promise.all(txs.map((t) => provider.signTransaction(t)));
    const sigs = [];
    for (const tx of signed) {
      const sig = await conn.sendRawTransaction(tx.serialize(), { skipPreflight: false });
      await conn.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight }, 'confirmed');
      sigs.push(sig);
      log && log({ label, sig, url: explorerTx(sig) });
    }
    return sigs;
  }
  const P = () => pdas(programId, st.owner, st.vaultId);

  return {
    kind: 'devnet',
    get ready() { return !!(st && st.vault && me); },
    get address() { return me ? me.toBase58() : null; },
    async connect() { const k = await connect(); return k.toBase58(); },
    async balance() { return me ? (await conn.getBalance(me)) / LAMPORTS_PER_SOL : 0; },
    reset() { st = null; save(null); },

    async setup(onStep) {
      if (!me) await connect();
      const mintKp = Keypair.generate();
      const vaultId = Date.now();
      const payees = SCENARIO.payees.map((x) => ({ ...x, wallet: Keypair.generate().publicKey.toBase58() }));
      st = { programId, owner: me.toBase58(), vaultId, mint: mintKp.publicKey.toBase58(), payees, vault: null };
      const p = P();
      const mint = mintKp.publicKey;
      const ownerAta = getAssociatedTokenAddressSync(mint, me);
      const rent = await getMinimumBalanceForRentExemptMint(conn);
      const contractHash = await sha256(SCENARIO.contractText);
      const now = Math.floor(Date.now() / 1000);
      const ixs = [
        SystemProgram.createAccount({ fromPubkey: me, newAccountPubkey: mint, space: MINT_SIZE, lamports: rent, programId: TOKEN_PROGRAM_ID }),
        createInitializeMint2Instruction(mint, 0, me, null),
        createAssociatedTokenAccountIdempotentInstruction(me, ownerAta, me, mint),
        createMintToInstruction(mint, ownerAta, me, SCENARIO.total),
        ixCreateVault(p, { owner: me, contractor: me, operator: me, mint }, {
          vaultId, contractHash, total: SCENARIO.total, startTs: now - 86400, endTs: now + 180 * 86400,
          categories: SCENARIO.categories,
        }),
        ixFund(p, me, ownerAta, SCENARIO.total),
      ];
      for (const x of payees) {
        const w = new PublicKey(x.wallet);
        ixs.push(createAssociatedTokenAccountIdempotentInstruction(me, getAssociatedTokenAddressSync(mint, w), w, mint));
      }
      for (const x of payees) ixs.push(ixRegisterPayee(p, me, new PublicKey(x.wallet), x.label));
      for (const x of payees) if (x.kyc) ixs.push(ixApproveKyc(p, me, new PublicKey(x.wallet)));
      onStep && onStep(provider.isBurner ? '데모 지갑으로 서명합니다' : '지갑에서 거래를 한 번에 승인해 주세요');
      await sendAll(ixs, [mintKp], '준비');
      st.vault = p.vault.toBase58();
      save(st);
    },

    async request(req) {
      const p = P();
      const v = dec.vault((await conn.getAccountInfo(p.vault)).data);
      const payee = st.payees.find((x) => x.key === req.payee);
      const wallet = payee ? new PublicKey(payee.wallet) : Keypair.generate().publicKey;
      const mint = new PublicKey(st.mint);
      const ata = getAssociatedTokenAddressSync(mint, wallet);
      const ixs = [];
      if (!payee) ixs.push(createAssociatedTokenAccountIdempotentInstruction(me, ata, wallet, mint));
      ixs.push(ixRequestPayment(p, me, wallet, ata, v.segmentCount, req.category, req.amount, req.evidence));
      await sendAll(ixs, [], '지급 요청');
    },
    async flagAnomaly(i) { await sendAll([ixFlagAnomaly(P(), me, i)], [], '이상신호'); },
    async setState(s, i) { await sendAll([ixSetState(P(), me, s, i)], [], '상태 변경'); },

    async read() {
      if (!st || !st.vault) return null;
      return readVaultState(conn, programId, st.vault, st.payees.map((x) => ({ key: x.key, label: x.label, kyc: x.kyc, wallet: x.wallet })));
    },
  };
}

export async function sha256(input) {
  const data = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  const h = await crypto.subtle.digest('SHA-256', data);
  return new Uint8Array(h);
}
