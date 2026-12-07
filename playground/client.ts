// 계약별 선금 금고 — devnet 시나리오 실행(Solana Playground 클라이언트)
// 부산·경남 조선·해양기자재 협력사 시나리오 14단계. 회사명은 모두 가상.
import * as spl from "@solana/spl-token";

const EOK = 100_000_000;
const enc = new TextEncoder();
const fixed = (s: string, n: number) => { const b = new Uint8Array(n); b.set(enc.encode(s).slice(0, n)); return Array.from(b); };
// Playground 클라이언트에는 crypto 전역이 없어 SHA-256을 직접 계산한다(Node crypto와 대조 확인)
function sha256(m: Uint8Array): Uint8Array {
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const l = m.length, n = ((l + 9 + 63) >> 6) << 6, p = new Uint8Array(n);
  p.set(m); p[l] = 0x80; const bits = l * 8;
  p[n - 4] = (bits >>> 24) & 255; p[n - 3] = (bits >>> 16) & 255; p[n - 2] = (bits >>> 8) & 255; p[n - 1] = bits & 255;
  const w: number[] = new Array(64); const r = (x: number, k: number) => (x >>> k) | (x << (32 - k));
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = (p[o + 4 * i] << 24) | (p[o + 4 * i + 1] << 16) | (p[o + 4 * i + 2] << 8) | p[o + 4 * i + 3];
    for (let i = 16; i < 64; i++) { const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3); const s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) { const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0; const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0; }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  const out = new Uint8Array(32); H.forEach((x, i) => { out[4 * i] = x >>> 24; out[4 * i + 1] = (x >>> 16) & 255; out[4 * i + 2] = (x >>> 8) & 255; out[4 * i + 3] = x & 255; });
  return out;
}
const sha = async (s: string) => Array.from(sha256(enc.encode(s)));
const le = (v: number, n: number) => { const b = Buffer.alloc(n); if (n === 8) b.writeBigUInt64LE(BigInt(v)); else b.writeUInt32LE(v); return b; };
const ZERO = Array(32).fill(0);
const REQ_DISC = Buffer.from([200, 214, 181, 94, 178, 84, 71, 247]);

const pid = pg.program.programId;
const me = pg.wallet.publicKey;
const conn = pg.connection;
const TEXT = "선박건조계약서(가상) | 발주자: 선주(가상) | 수급자: 한바다중공업(가상) | 선박: 5만톤급 석유화학제품운반선 1척 | " +
  "선금 200억원 | 사용 계획: 후판 60억원, 기자재 80억원, 노무비 40억원 | 집행기간: 계약일부터 180일";
const CATS = [
  { name: "후판", limit: 60 * EOK, ev: true, evName: "납품 확인서" },
  { name: "기자재", limit: 80 * EOK, ev: true, evName: "검수 확인서" },
  { name: "노무비", limit: 40 * EOK, ev: false, evName: "" },
];
const PAYEES = [
  { key: "steel", label: "수영강판(가상)", kyc: true },
  { key: "engine", label: "해솔엔진(가상)", kyc: true },
  { key: "outfit", label: "미음기자재(가상)", kyc: true },
  { key: "labor", label: "다대인력(가상)", kyc: true },
  { key: "pending", label: "명지상사(가상)", kyc: false },
].map((p) => ({ ...p, kp: web3.Keypair.generate() }));
type Step = { t: "req"; p: string; c: number; a: number; ev: boolean } | { t: "anom"; target: string } | { t: "state"; s: string; target?: string };
const SCRIPT: Step[] = [
  { t: "req", p: "steel", c: 0, a: 30 * EOK, ev: true },
  { t: "req", p: "engine", c: 1, a: 25 * EOK, ev: false },
  { t: "req", p: "pending", c: 1, a: 10 * EOK, ev: true },
  { t: "req", p: "labor", c: 2, a: 45 * EOK, ev: false },
  { t: "req", p: "engine", c: 1, a: 25 * EOK, ev: true },
  { t: "req", p: "outfit", c: 1, a: 20 * EOK, ev: true },
  { t: "req", p: "labor", c: 2, a: 15 * EOK, ev: false },
  { t: "anom", target: "outfit" },
  { t: "state", s: "hold", target: "outfit" },
  { t: "req", p: "labor", c: 2, a: 5 * EOK, ev: false },
  { t: "state", s: "active" },
  { t: "req", p: "steel", c: 0, a: 10 * EOK, ev: true },
  { t: "state", s: "locked" },
  { t: "req", p: "steel", c: 0, a: 5 * EOK, ev: true },
];
const tx = (sig: string) => `https://explorer.solana.com/tx/${sig}?cluster=devnet`;

const vaultId = Date.now();
const [vault] = web3.PublicKey.findProgramAddressSync([Buffer.from("vault"), me.toBuffer(), le(vaultId, 8)], pid);
const [vaultToken] = web3.PublicKey.findProgramAddressSync([Buffer.from("vault_token"), vault.toBuffer()], pid);
const payeePda = (w: web3.PublicKey) => web3.PublicKey.findProgramAddressSync([Buffer.from("payee"), vault.toBuffer(), w.toBuffer()], pid)[0];
const segPda = (i: number) => web3.PublicKey.findProgramAddressSync([Buffer.from("segment"), vault.toBuffer(), le(i, 4)], pid)[0];

console.log("program", pid.toBase58());
console.log("wallet", me.toBase58(), (await conn.getBalance(me)) / web3.LAMPORTS_PER_SOL, "SOL");

// 1) 원화 디지털자산 자리의 테스트 토큰(소수점 0, 1개 = 1원)
const mint = await spl.createMint(conn, pg.wallet.keypair, me, null, 0);
const ownerAta = await spl.getOrCreateAssociatedTokenAccount(conn, pg.wallet.keypair, mint, me);
await spl.mintTo(conn, pg.wallet.keypair, mint, ownerAta.address, me, 200 * EOK);
console.log("mint", mint.toBase58());
console.log("contract hash", Buffer.from(await sha(TEXT)).toString("hex"));

// 2) 금고 생성과 선금 예치
const now = Math.floor(Date.now() / 1000);
let sig = await pg.program.methods
  .createVault(new BN(vaultId), await sha(TEXT), new BN(200 * EOK), new BN(now - 86400), new BN(now + 180 * 86400),
    CATS.map((c) => ({ name: fixed(c.name, 16), limit: new BN(c.limit), evidenceRequired: c.ev })))
  .accounts({ owner: me, contractor: me, operator: me, mint, vault, vaultToken })
  .rpc();
console.log("create_vault", tx(sig));
sig = await pg.program.methods.fund(new BN(200 * EOK)).accounts({ owner: me, vault, ownerToken: ownerAta.address, vaultToken }).rpc();
console.log("fund", tx(sig));

// 3) 협력사 등록, KYC 승인(명지상사는 KYC 전)
for (const p of PAYEES) {
  await spl.getOrCreateAssociatedTokenAccount(conn, pg.wallet.keypair, mint, p.kp.publicKey);
  sig = await pg.program.methods.registerPayee(fixed(p.label, 24)).accounts({ contractor: me, vault, wallet: p.kp.publicKey, payee: payeePda(p.kp.publicKey) }).rpc();
  console.log("register_payee", p.label, tx(sig));
  if (p.kyc) {
    sig = await pg.program.methods.approveKyc().accounts({ operator: me, vault, payee: payeePda(p.kp.publicKey) }).rpc();
    console.log("approve_kyc", p.label, tx(sig));
  }
}

// 4) 시나리오 14단계
const segOf: { key: string; idx: number }[] = [];
const lastSeg = (key: string) => { const s = segOf.filter((x) => x.key === key); return s.length ? s[s.length - 1].idx : null; };
for (let k = 0; k < SCRIPT.length; k++) {
  const st = SCRIPT[k];
  if (st.t === "req") {
    const p = PAYEES.find((x) => x.key === st.p)!;
    const v: any = await pg.program.account.vault.fetch(vault);
    const idx = Number(v.segmentCount);
    const ev = st.ev ? await sha(`${CATS[st.c].evName}(가상) | ${p.label} | ${CATS[st.c].name} | ${st.a}원 | ${new Date().toISOString()}`) : ZERO;
    // 지급 요청은 Rust 직렬화와 바이트 대조를 마친 형식으로 명령 데이터를 직접 만든다
    const amt = Buffer.alloc(8); amt.writeBigUInt64LE(BigInt(st.a));
    const data = Buffer.concat([REQ_DISC, Buffer.from([st.c]), amt, Buffer.from(ev)]);
    const keys = [
      { pubkey: me, isSigner: true, isWritable: true },
      { pubkey: vault, isSigner: false, isWritable: true },
      { pubkey: vaultToken, isSigner: false, isWritable: true },
      { pubkey: p.kp.publicKey, isSigner: false, isWritable: false },
      { pubkey: payeePda(p.kp.publicKey), isSigner: false, isWritable: false },
      { pubkey: spl.getAssociatedTokenAddressSync(mint, p.kp.publicKey), isSigner: false, isWritable: true },
      { pubkey: segPda(idx), isSigner: false, isWritable: true },
      { pubkey: spl.TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: web3.SystemProgram.programId, isSigner: false, isWritable: false },
    ];
    try {
      sig = await web3.sendAndConfirmTransaction(conn, new web3.Transaction().add(new web3.TransactionInstruction({ programId: pid, keys, data })), [pg.wallet.keypair], { commitment: "confirmed" });
    } catch (e: any) { console.log("FAIL", e.message, JSON.stringify(e.logs || [])); throw e; }
    const s: any = await pg.program.account.segment.fetch(segPda(idx));
    segOf.push({ key: p.key, idx });
    console.log(`${k + 1}. request ${p.label} ${st.a / EOK}억원 → ${s.executed ? "지급" : "거절"} reason=${s.reason}`, tx(sig));
  } else if (st.t === "anom") {
    const i = lastSeg(st.target)!;
    sig = await pg.program.methods.flagAnomaly().accounts({ operator: me, vault, segment: segPda(i) }).rpc();
    console.log(`${k + 1}. flag_anomaly #${i + 1}`, tx(sig));
  } else {
    const i = st.target ? lastSeg(st.target) : null;
    const ns = st.s === "hold" ? { hold: {} } : st.s === "locked" ? { locked: {} } : { active: {} };
    sig = await pg.program.methods.setState(ns as any).accounts({ operator: me, vault, segment: i == null ? null : segPda(i) }).rpc();
    console.log(`${k + 1}. set_state ${st.s}${i == null ? "" : " #" + (i + 1)}`, tx(sig));
  }
}

const v: any = await pg.program.account.vault.fetch(vault);
const bal = await conn.getTokenAccountBalance(vaultToken);
console.log("RESULT", JSON.stringify({
  programId: pid.toBase58(), vault: vault.toBase58(), mint: mint.toBase58(),
  total: v.totalBudget.toString(), funded: v.funded.toString(), executed: v.executed.toString(),
  controlled: v.controlled.toString(), exposure: (BigInt(v.totalBudget.toString()) - BigInt(v.controlled.toString())).toString(),
  vaultBalance: bal.value.amount, segments: Number(v.segmentCount), rejected: Number(v.rejectedCount), state: Object.keys(v.state)[0],
}));
