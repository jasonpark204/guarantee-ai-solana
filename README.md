# Guarantee.ai · 계약 대금 금고 (Solana)

**계약서대로 대금이 흐르게 하고, 남은 위험만 보증기관에 잇습니다.**

블록체인의 장점을 끝까지 살려 전통 금융기관을 잇고, 성실한 사람에게 더 많은 금융 기회를 엽니다.

> 금고 층은 등록특허 제10-3048854호의 실시예입니다. 개인 연구이며 재직 회사와 무관합니다.
> 발표 덱의 「볼트」, 「볼트 레이어」, 「토큰 레이어」는 이 저장소의 「금고」, 「금고 층」(`contract_vault`), 「토큰 층」과 같은 것입니다. 12.05 실행 기록(`RUN.md`)의 「확인된 원가」, 「완충」, 「확인 철회」, 「멈춘 몫」은 덱의 「검증 원가」, 「초과담보(OC)」, 「확인 취소」, 「이전이 제한된 몫」입니다.

## 30초 요약

- **한 문장.** 계약 하나마다 금고 하나. 조건을 모두 통과한 지급만 나가고, 거절도 사유와 함께 체인에 남습니다. 지급마다 위험노출액이 체인에서 바로 읽힙니다.
- **보증기관에 주는 숫자.** 위험노출액 = 총 예산 − Σ(지급액 × 통제계수). 보증기관과 은행은 이 숫자로 한도와 요율을 정합니다. Guarantee.ai는 돈을 맡지 않고, 보증을 팔거나 중개하지 않습니다.
- **devnet 실행 두 번.**
  - 2026-11-19: 금고 층 단독, 조선기자재 선금 200억원 14단계, 거래 25건.
  - 2026-12-05: 금고 층과 토큰 층, 스크러버 개조 20억원 15단계, 거래 49건, 검산 38/38 일치.
- **검증.** Rust 단위 시험 7개 통과. 명령 7종의 웹 인코딩이 Rust 직렬화와 바이트 단위로 일치(7/7). devnet 계정 원본을 웹이 같은 값으로 읽는지 대조.

| | |
|---|---|
| 데모 | `demo/index.html`을 브라우저로 엽니다(설치 없음, 지갑 없이 devnet 기록 읽기 가능) |
| 빌드·시험 | `cd programs/contract_vault && cargo test` |
| devnet 기록 | [`runs/devnet_run_2026-11-19.txt`](runs/devnet_run_2026-11-19.txt), [`runs/scrubber_2026-12-05/RUN.md`](runs/scrubber_2026-12-05/RUN.md) |
| 라이선스 | 열람·실행·검토 목적만 허락([`LICENSE`](LICENSE)) |

## 솔라나 활용 내역

| 솔라나 기능 | 여기서 하는 일 | 확인 |
|---|---|---|
| PDA 금고(계약마다 하나) | 시드 "vault" + 발주자 + 금고 번호. 개인 키가 없는 계약별 금고 | `create_vault` |
| PDA 금고 토큰 계정 | 금고가 소유한 토큰 계정. 프로그램 서명으로만 지급 | `request_payment` |
| 지급구간(Segment) 계정 | 지급·거절마다 하나씩 생겨 사유 코드, 통제계수, 통제범위 기여액을 담음 | 11.19 실행 10건(지급 5, 거절 5) |
| 거절을 성공 거래로 기록 | 조건이 어긋나도 거래를 되돌리지 않고 돈만 내보내지 않음. 거절이 감사 기록으로 남음 | 11.19 거절 5건, 12.05 거절 2건(사유 6, 1) |
| 상태머신 | 활성 ↔ 보류, 잠금(되돌릴 수 없음). 보류·잠금의 근거 구간은 통제계수 0 | 11.19 9·11·13단계, 12.05 23·25번 |
| SPL 토큰 | 금고를 만들 때 지킬 결제 토큰을 정하고, 다른 토큰은 거절(`WrongMint`) | 테스트 결제 토큰 |
| 계정 직접 판독 | 웹이 IDL 없이 Anchor 판별자 + Borsh로 명령을 만들고 계정을 읽음 | `app/test/xcheck.mjs` 7/7 |
| 두 프로그램 결합 | 토큰 층 프로그램이 금고 계정을 읽어 발행·이전을 판단하고, 읽은 계정의 소유 프로그램을 확인 | 12.05 실행 49건 |

## 무엇을 푸는가

계약 대금은 선금으로 먼저 나가고, 계약 밖으로 새면 공정이 멈추고 협력사 대금이 끊깁니다. 2026년 7월부터 국내 공공계약은 선금의 일부를 먼저 주고 이행이 확인되면 나머지를 줍니다. 남은 질문은 그 확인을 누가, 언제 하느냐입니다.

이 금고는 돈이 움직이는 순간에 확인합니다. 그리고 그 결과를 보증기관과 은행이 쓰는 숫자(위험노출액)로 남깁니다. 계약담당공무원이 선금 사용내역과 하수급 배분을 증빙 서류로 대조하던 일도 금고 기록 조회로 할 수 있어, 확인 업무가 줄어듭니다(그 기록을 확인 자료로 인정하는 규정은 아직 없습니다).

## 부산과의 연관성

- **협력사.** 부산에는 조선기자재 산업 기반과 선박 수리 경험이 쌓여 있습니다. 선금이 계약대로 협력사까지 가는지를 확인하는 금고의 첫 쓰임새가 여기 있습니다. 11.19 실행은 조선기자재 선금, 12.05 실행은 부산 선박의 스크러버 개조 시나리오입니다(회사·선박은 가상).
- **금융.** 부산에는 정책금융기관의 해양금융 부서와 거래소·예탁결제 인프라가 함께 있습니다. 금고 기록(위험노출액, 검증 원가)을 읽을 보증기관·은행·증권사가 같은 도시에 있습니다.
- **토큰증권 실증.** 선박 탈황장치(스크러버) 금융리스채권을 토큰증권으로 내는 실증이 2026년 부산에서 진행됐습니다. 그 실증이 남긴 숙제 가운데 설비를 먼저 사는 구간의 위험과 발행 준비 시간을 줄이는 데 금고 기록을 씁니다. 자산보유자 자격은 금고가 풀지 못하는 제도 과제입니다.
- **다음 단계(제안).** 외부 보안 감사와 운영 키 다중 서명을 마친 뒤, 부산의 기자재·수리조선 계약 한 건을 시험 토큰으로 시범 운영합니다. 정해진 상대는 아직 없습니다.

## 금고 프로그램

`programs/contract_vault/src/lib.rs` · Anchor 0.29 · 명령 7개, 프로그램 계정 3종(Vault, Payee, Segment)과 금고 토큰 계정

| 명령 | 누가 | 하는 일 |
|---|---|---|
| `create_vault` | 발주자 | 계약서에서 뽑은 파라미터(총 예산, 허용 카테고리, 카테고리별 한도, 집행기간, 계약서 해시)로 금고와 금고 토큰 계정을 만든다 |
| `fund` | 발주자 | 선금을 금고 주소로 예치한다(총 예산 이내) |
| `register_payee` | 수급자 | 지급대상 후보(협력사 지갑)를 등록한다 |
| `approve_kyc` | 운영자 | KYC를 마친 협력사를 화이트리스트에 올린다 |
| `request_payment` | 수급자 | 조건을 모두 만족하면 지급하고, 아니면 거절 사유를 지급구간 기록에 남긴다 |
| `set_state` | 운영자 | 활성 ↔ 보류, 잠금. 사유 구간을 넘기면 그 구간의 통제계수를 0으로 한다 |
| `flag_anomaly` | 운영자 | 이상신호가 검출된 구간의 통제계수를 0.5로 낮춘다 |

### 판정 순서와 사유 코드

| 코드 | 사유 |
|---|---|
| 0 | 지급 |
| 1 | 금고가 활성상태가 아님(보류·잠금) |
| 2 | 집행기간 밖 |
| 3 | 화이트리스트에 없음(미등록 또는 KYC 전) |
| 4 | 허용되지 않은 카테고리 |
| 5 | 카테고리 한도 초과 |
| 6 | 증빙이 필요한 카테고리인데 오프체인 증빙 참조값(32바이트 해시)이 없음 |
| 7 | 금고 잔액 부족 |

### 위험노출액

```
통제범위 내 금액 = Σ (지급구간 금액 × 통제계수)
  통제계수 1   : 활성상태에서 조건을 모두 만족해 지급되고 통제범위에 남은 구간
  통제계수 0.5 : 그 가운데 이상신호가 검출된 구간
  통제계수 0   : 미집행분, 보류·잠금의 근거가 되어 통제범위를 벗어난 구간
위험노출액 = 총 예산 − 통제범위 내 금액
```

## devnet 실행 기록

### ① 금고 층 단독 · 조선기자재 선금 200억원 14단계 (2026-11-19)

| 항목 | 값 |
|---|---|
| 프로그램 | [`3Xt2VczMskvymWUzv8qMGfoQ1mERn6PFNN1FAutFA4Ug`](https://explorer.solana.com/address/3Xt2VczMskvymWUzv8qMGfoQ1mERn6PFNN1FAutFA4Ug?cluster=devnet) |
| 시나리오 금고 | [`DQuLTN6FuGws5HHsaWA2jPeydVWvngWztJCNCRyhh5c9`](https://explorer.solana.com/address/DQuLTN6FuGws5HHsaWA2jPeydVWvngWztJCNCRyhh5c9?cluster=devnet) |
| 거래 | 25건(준비 11 + 시나리오 14) — [`runs/devnet_run_2026-11-19.txt`](runs/devnet_run_2026-11-19.txt) |
| 결과 | 예치 200억원, 집행 100억원, 통제범위 내 80억원, 위험노출액 120억원, 거절 5건(사유 6·3·5·1·1), 금고 잠금 |

### ② 금고 층 + 토큰 층 · 스크러버 개조 20억원 15단계 (2026-12-05)

| 항목 | 값 |
|---|---|
| 금고 층 프로그램 | 위와 같음(11.19 배포분 그대로) |
| 토큰 층 프로그램 | [`2TPWvTAZb56eRjvTUJfkakqa7NMABpUMsactGQmpYpKW`](https://explorer.solana.com/address/2TPWvTAZb56eRjvTUJfkakqa7NMABpUMsactGQmpYpKW?cluster=devnet) |
| 금고 | [`EpUPxT7pFVXdC85XfgZzdPqXUxAp8bbZ2SdqgZxNV46H`](https://explorer.solana.com/address/EpUPxT7pFVXdC85XfgZzdPqXUxAp8bbZ2SdqgZxNV46H?cluster=devnet) |
| 거래 | 49건 — [`runs/scrubber_2026-12-05/RUN.md`](runs/scrubber_2026-12-05/RUN.md) |
| 결과 | 금고 집행 20억원. 완공일에 12억원·6억원어치를 발행해 대금 18억원이 리스사로 돌아감. 운항 중 리스료 3,600만원 입금과 분배를 두 번 실행(10·14단계). 검증 원가를 넘는 발행은 체인 거절(오류 6015). 설치 하자 금액 4.5억원 가운데 초과담보 2억원을 넘는 2.5억원어치만 이전이 막히고(오류 6021), 보수 확인 뒤 풀려 미뤄 둔 분배금 500만원이 나감(이 실행은 하자 ①의 하자보수보증 보상금 입금을 대금 반환 명령으로, 추가 하자를 확인 취소 명령으로 기록). 검산 38/38 일치 |

공사 중에는 금고가 단계마다 돈을 지키고, 완공일에는 검증 원가 안에서만 토큰증권을 냅니다.

## 토큰 층 (특허출원 중)

토큰 층은 출원공개 전이라 **소스를 이 저장소에 넣지 않았습니다.** 위 프로그램 주소와 실행 기록, 아래 결과만 공개합니다.

- 검증 원가 안에서만 발행됩니다. 넘는 발행은 체인이 거절합니다.
- 하자 금액은 초과담보(OC, 리스사가 팔지 않고 남긴 몫), 곧 1차 손실 흡수 장치(First-loss Buffer)가 먼저 떠안고, 넘는 만큼만 그 공정에 묶인 토큰의 이전이 제한됩니다. 보수가 확인되면 풀리고, 보수가 안 되면 하자보수보증으로 대체 시공하며, 그래도 못 메우면 손실을 확정해 원금을 감액합니다(발행 조건으로 정함).
- 재시공이 확인되면 풀리고, 제한된 동안 미뤄 둔 분배금이 지급됩니다.

## 시험과 검증

```bash
cd programs/contract_vault
cargo test                                # 판정 로직 단위 시험 7개 + 직렬화 기준값 출력
cargo test --test fixtures -- --nocapture > ../../app/test/fixtures.txt
cd ../../app && npm install && node build.mjs   # 데모 번들
node test/xcheck.mjs                      # 웹 인코딩 ↔ Rust 직렬화 대조
node test/readcheck.mjs ../runs/dump_2026-11-19.json   # devnet 계정 원본 → 데모 판독 대조
python3 test/e2e.py                       # 화면 점검(시나리오 14단계, devnet 판독, 모바일 넘침, 오류)
```

| 시험 | 결과(2026-12-06 다시 실행) |
|---|---|
| 단위 시험 `cargo test` | 7/7 통과: 조건별 거절, 조건 충족 시 지급, 한도에 이미 쓴 금액 반영, 증빙이 필요 없는 카테고리, 통제계수에 따른 노출액, 계정 크기와 직렬화 일치, 프로그램 ID |
| 웹 인코딩 대조 `xcheck.mjs` | 명령 7종 7/7 바이트 일치, 계정 3종 필드 순서대로 판독 |
| devnet 원본 판독 `readcheck.mjs` | 11.19 금고 계정 원본을 같은 값(집행 100억원, 통제 80억원, 거절 5건, 잠금)으로 읽음 |
| devnet 15단계 검산 | 단계마다 체인 계정을 다시 읽어 38/38 일치(12.05) |

## 한계 (정직하게)

- devnet과 테스트 토큰으로만 돌렸습니다. 실제 지급 서비스가 아닙니다.
- 원화 결제 수단은 아직 체인 위에 없습니다. 원화 스테이블코인 법안은 국회에 있고, 예금토큰은 정부 국고 집행 실증 단계입니다. 금고는 만들 때 지킬 토큰을 정하므로, 원화 토큰이 열리면 그 토큰을 넣습니다.
- 운영자 키 하나가 KYC 승인, 이상신호, 상태 변경을 맡습니다. 데모에서는 지갑 하나가 발주자·수급자·운영자 세 역할을 합니다. 실제 운용에서는 각자 서명하고, 운영자 권한은 인가 기관과 다중 서명으로 나눠야 합니다.
- 프로그램의 업그레이드 권한을 없애지 않았습니다(devnet 시연용). 토큰 층은 배포 지갑 `A27vq…Z9Kne`이 권한을 가진 것을 탐색기에서 확인했습니다(12.06).
- 금고는 증빙의 32바이트 해시가 있는지만 확인합니다. 증빙 내용이 참인지는 체인 밖 확인 주체의 몫입니다.
- 외부 보안 감사는 받지 않았습니다.
- 데모의 보증기관 패널(위험점수, 보증료율, 담보 수준)은 시연값입니다. 실제 인수와 요율은 각 보증기관의 심사를 따릅니다.

## 데모 화면 쓰기

- `demo/index.html`을 브라우저로 엽니다.
- **시뮬레이션**: 지갑 없이 금고 프로그램과 같은 규칙으로 재현합니다. 「금고 만들기」 → 「다음 단계 실행」을 차례로 누르거나 「자동 재생」을 누릅니다.
- **Solana devnet · 실제 기록 보기**: 지갑 없이 11.19 금고를 읽어 지급구간, 거절 사유, 위험노출액을 그대로 보여 줍니다. 금고와 지급구간마다 Solana Explorer 링크가 붙습니다.
- **Solana devnet · 직접 실행**: Program ID를 넣고 devnet 지갑 확장 프로그램 또는 「데모 지갑」을 고른 뒤, https://faucet.solana.com 에서 devnet SOL을 받아 시나리오를 실행합니다.

## Solana Playground로 다시 배포하기

설치 없이 브라우저에서 빌드·배포합니다(anchor-lang 0.29.0).

1. https://beta.solpg.io 에서 Playground 지갑을 만들고 devnet에 연결합니다.
2. 새 프로젝트(Anchor) → `src/lib.rs`에 `programs/contract_vault/src/lib.rs`를 붙여 넣습니다.
3. https://faucet.solana.com 에서 devnet SOL을 받고 Build → Deploy를 누릅니다.
4. `client/client.ts`에 `playground/client.ts`를 넣고 Run을 누르면 시나리오 14단계를 devnet에서 실행하고 거래마다 Explorer 링크를 출력합니다.

devnet이 새 배포에 sBPF v3 형식을 요구하면, Anchor CLI로 v3 빌드한 파일을 Playground의 Program binary로 가져와 배포합니다(12.05 토큰 층 배포 때 쓴 방법).

## 저장소 구성

| 경로 | 내용 |
|---|---|
| `programs/contract_vault/` | 금고 프로그램 소스와 시험. devnet에 배포한 소스와 같습니다 |
| `app/` | 웹 데모 소스(시뮬레이션 + devnet 모드), 번들 스크립트, 대조 시험 |
| `demo/index.html` | 바로 여는 데모 화면(스크립트를 한 파일에 담음) |
| `playground/client.ts` | Solana Playground에서 14단계를 devnet에 실행하는 클라이언트 |
| `runs/` | devnet 실행 기록(거래 서명·Explorer 링크), 11.19 금고 계정 원본, 12.05 15단계 기록 |

## For reviewers (English)

**Why.** To make the most of what blockchains do well to connect traditional financial institutions, and to open more financial opportunities to people who honour their contracts.

**What it is.** One Solana vault per contract. Payments leave only when all vault conditions pass; rejections are recorded onchain with a reason code instead of reverting; every payment segment carries a control coefficient, so the remaining risk exposure (total budget − controlled amount) is readable onchain. Guarantors and banks can set limits and premiums from that number. Guarantee.ai is designed to hold no funds (the demo upgrade authority is not yet revoked) and does not sell or broker guarantees; any cover is written by guarantors.

**Evidence.** Two devnet runs: (1) vault layer alone, 14-step shipbuilding-supplier scenario, 25 transactions, 2026-11-19; (2) vault layer plus token layer, 15-step scrubber retrofit scenario (KRW 2.0bn), 49 transactions (including two lease-payment receipts of KRW 36m, each distributed pro rata), 38/38 onchain checks, 2026-12-05. Rust unit tests 7/7; instruction encoding in the web demo matches Rust serialization byte-for-byte (7/7).

**Scope of disclosure.** The vault layer implements Korean Patent No. 10-3048854 and is published here for review. The token layer is patent pending; only its program address, run log and outcomes are published (issuance capped at verified cost; a defect amount is absorbed first by the over-collateral as a first-loss buffer, and only the excess is restricted, released once the repair is confirmed).

**Why Busan.** The suppliers who receive these advances (marine-equipment makers and ship-repair yards), maritime-finance desks, the exchange and securities depository, and Korea's scrubber lease-receivable token pilot are all in one city. The vault targets two open issues from that pilot: warehousing risk and time to issuance. Originator eligibility is a regulatory matter the vault does not solve.

**Limits.** Devnet and test tokens only; a single operator key in the demo; upgrade authority not revoked; no external audit; guarantor-panel figures are illustrative. Personal research, unrelated to the author's employer.

## 권리와 고지

- 이 저장소의 금고 층은 등록특허 제10-3048854호(프로젝트 자금의 스마트 컨트랙트 기반 집행 관리 시스템)의 실시예입니다. 코드 열람이나 실행의 허락은 특허 실시의 허락을 포함하지 않습니다(`LICENSE`).
- 회사명, 선박, 기관은 모두 가상입니다. devnet 테스트 토큰은 가치가 없습니다.
- 화면에서 「특허출원 중」으로 표시한 부분은 결과만 보여 주며, 작동 방식은 공개하지 않습니다.
- Guarantee.ai는 보증을 판매하거나 중개하지 않습니다. 개인 연구이며 재직 회사와 무관합니다.

## 사용한 공개 소프트웨어

데모 화면(`demo/index.html`)에는 아래 라이브러리가 고치지 않은 상태로 묶여 들어 있습니다. 각 라이선스는 해당 저장소와 npm 패키지에 있습니다.

| 라이브러리 | 라이선스 |
|---|---|
| @solana/web3.js 1.99, @solana/buffer-layout, @solana/codecs | MIT |
| @solana/spl-token 0.4 | Apache-2.0 |
| borsh 0.7 | Apache-2.0 |
| buffer, bn.js, bs58, @noble/curves, @noble/hashes, superstruct, jayson | MIT |
| rpc-websockets 9.3 (@solana/web3.js가 씀) | LGPL-3.0 — 원본 그대로 쓰며, `app/`의 소스와 `build.mjs`로 다른 판으로 바꿔 다시 묶을 수 있습니다 |

프로그램(`programs/contract_vault`)은 anchor-lang·anchor-spl 0.29.0(Apache-2.0)을 씁니다. 위 라이브러리의 권리는 각 저작자에게 있으며, 이 저장소의 LICENSE는 그 밖의 부분에만 적용됩니다.
