# SEA (Secure Execution Assurance) · 계약 대금 온체인 볼트 (Solana)

Guarantee.ai

[![tests](https://github.com/jasonpark204/guarantee-ai-solana/actions/workflows/ci.yml/badge.svg)](https://github.com/jasonpark204/guarantee-ai-solana/actions/workflows/ci.yml) [![devnet](https://github.com/jasonpark204/guarantee-ai-solana/actions/workflows/devnet.yml/badge.svg)](https://github.com/jasonpark204/guarantee-ai-solana/actions/workflows/devnet.yml)

[▶ 피칭 영상](https://youtu.be/SN7UhTwHH8k) · [▶ 데모 영상(2분 13초)](https://youtu.be/m6Tzv2OiEIw) · [웹 데모](https://guarantee.ai.kr/demo/) · [정부 교량 선금 데모](https://guarantee.ai.kr/demo/bridge/) · [홈페이지](https://guarantee.ai.kr) · [English](#for-reviewers-english)

**계약 대금이 토큰으로 결제되면, 금융기관은 사후 서류가 아니라 자금 흐름을 실시간으로 봅니다.**

선금은 약정 용도로만 집행되고, 용도 이탈은 발주자와 금융기관에 즉시 드러납니다. 정보 비대칭이 줄어든 만큼 보증과 여신이 늘어납니다. 블록체인의 장점을 끝까지 살려 전통 금융기관을 잇고, 성실한 사람에게 더 많은 금융 기회를 엽니다. 보증은 보증기관이 합니다.

**SEA(Secure Execution Assurance)** · 프로그래머블 컨트랙트로 대금을 약정 용도대로만 집행하고, 그 기록을 금융기관의 보증·여신 심사에 잇는 온체인 볼트입니다. 이 저장소가 그 구현입니다. Guarantee.ai는 서비스 이름입니다. Assurance는 「보증」이 아니라 「보장」의 뜻입니다. 집행이 약정 용도대로 이뤄지도록 보장하고, 보증은 보증기관이 합니다.

> SEA 층은 등록특허 제10-3048854호의 실시예입니다. 개인 연구이며 재직 회사와 무관합니다.
> 발표 덱·홈페이지·이 저장소 모두 「SEA」라고 부릅니다. 코드 이름 `contract_vault`(SEA 층), 데모 화면의 「SEA 레이어」, 12.09 이전 자료와 소스 코드 주석(`lib.rs`, `client.ts`)의 「금고」·「볼트」는 모두 같은 것입니다. 소스는 devnet에 배포한 그대로 두려고 주석을 고치지 않았습니다. 12.05 실행 기록(`RUN.md`)의 「확인된 원가」, 「완충」, 「확인 철회」, 「멈춘 몫」은 덱의 「검증 원가」, 「초과담보(OC)」, 「확인 취소」, 「이전이 제한된 몫」입니다. 이 저장소의 「위험노출액」은 덱·홈페이지 데모의 「미통제 금액」과 같은 값입니다.

## 왜 필요한가

지금 공급망에서는 선금이 발주자에서 1차, 2차 협력사로 한 단계 내려갈 때마다, 받는 쪽이 선금반환보증을 새로 가입해 냅니다.

```mermaid
flowchart LR
  O["발주자"] -- "선금" --> T1["1차 협력사"]
  T1 -- "선금" --> T2["2차 협력사"]
  T2 -- "선금" --> T3["3차 협력사"]
  T1 -. "선금보증" .-> O
  T2 -. "선금보증" .-> T1
  T3 -. "선금보증" .-> T2
```

- **계단마다 보증이 쌓입니다.** 같은 돈에 보증이 층층이 붙습니다.
- **많이 수주할수록 새 보증이 막힙니다.** 이미 발급된 선금보증이 한도를 채워, 일감을 많이 따낸 기업일수록 새 계약의 보증을 받기 어렵습니다. RG(선수금환급보증)가 막힌 한 조선사 대표는 「선금은 전부 건조에 쓰고 하나하나 증빙할 테니 RG만 나오게 해 달라」고 했습니다.
- **원인은 확인할 수단이 없다는 것입니다.** 그 선금이 정말 그 계약에 쓰이는지 미리 볼 수 없어, 금융기관은 회사 전체의 신용과 한도로만 판단합니다.
- **SEA는 계약마다 집행을 확인합니다.** 선금이 약정 용도로 집행된 것이 기록으로 확인되면, 제대로 집행된 만큼 보증을 덜어낼 수 있고 한도가 다시 열립니다. 그래야 기업이 도전적인 수주에도 응할 수 있습니다. 이 저장소에서 그 숫자가 `위험노출액 = 총 예산 − Σ(지급액 × 통제계수)`이고, 체인에서 바로 읽힙니다.
- **원화 주권.** 수출 대금을 USDC로 받더라도 국내에서는 대응하는 원화 토큰으로 받아, 국내 생산기업의 결제 대금 혈맥을 타게 해야 합니다. SEA는 만들 때 결제 토큰을 하나로 고정하므로(`WrongMint`), 원화 토큰이 열리면 그 토큰을 그대로 넣습니다.

공급망 선금 구조의 일반적 모습이며, 보증 요구 방식과 한도는 계약·업종·보증기관마다 다릅니다. 개별 기업의 사례는 특정하지 않습니다. 보증을 덜어낼지는 각 보증기관이 정합니다.

## 권리

| 층 | 권리 상태 | 이 저장소에 공개한 범위 |
|---|---|---|
| **SEA 층** (`programs/contract_vault`) | **등록특허 제10-3048854호** 「프로젝트 자금의 스마트 컨트랙트 기반 집행 관리 시스템」 (대한민국, 2026.11.11 등록) | 소스, 시험, devnet 실행 기록 |
| 토큰 층 | 특허출원 중(출원공개 전) | 프로그램 주소, 실행 기록, 결과만 |
| 해외 | **PCT 국제출원 중** · 등록특허 제10-3048854호를 기초로 한 국제출원 PCT/KR2026/019714 | 국제공개 전 |

SEA 층은 등록된 권리의 실시예입니다. 코드 열람이나 실행의 허락은 특허 실시의 허락을 포함하지 않습니다([`LICENSE`](LICENSE)). 공공 발주기관에는 무상 실시를 허락하는 방침이고, 시스템을 구축·운영하는 사업자와 금융기관은 협의 대상입니다.

**바로 가기** · [왜 필요한가](#왜-필요한가) · [권리](#권리) · [데모 세 가지](#데모-세-가지) · [정부 선금 제도와 맞는 자리](#정부-선금-제도와-맞는-자리) · [3분에 확인하기](#3분에-확인하기) · [구조 한눈에](#구조-한눈에) · [자주 받는 질문](#자주-받는-질문) · [기대 효과](#기대-효과) · [devnet 실행 기록](#devnet-실행-기록) · [한계](#한계-정직하게) · [For reviewers (English)](#for-reviewers-english)

## 3분에 확인하기

**한 줄로 확인(지갑·설치 없음, Node 18 이상).** Solana devnet을 직접 읽어 이 저장소의 기록과 대조합니다.

```bash
node app/test/live.mjs
```

```text
OK   SEA 층 프로그램 3Xt2VczMskvymWUzv8qMGfoQ1mERn6PFNN1FAutFA4Ug 실행 가능
OK   토큰 층 프로그램 2TPWvTAZb56eRjvTUJfkakqa7NMABpUMsactGQmpYpKW 실행 가능
OK   12.05 실행 거래 49/49건이 기록과 일치(체인 거절 2건 포함)
OK   11.19 SEA 계정 22/22개가 저장소 원본과 바이트 단위로 일치
```

같은 확인을 저장소에 올릴 때마다 GitHub Actions가 다시 돌립니다(위의 `devnet` 배지). 2026-12-09에 devnet에서 위 결과를 확인했습니다.

**거래 하나씩 보기.** 설치 없이 Solana Explorer에서 바로 볼 수 있는 12.05 실행(스크러버 개조 20억원)의 거래입니다. 번호는 [`RUN.md`](runs/scrubber_2026-12-05/RUN.md)의 거래 번호입니다.

| 확인할 것 | 거래 | 볼 곳 |
|---|---|---|
| 조건을 통과한 지급만 나간다 | [12번](https://explorer.solana.com/tx/524rRSu9bASu3GvxVCg9ceEtqBgceKcixzoVXyd7TVAMpSFZtWve5bbQ9E9WHZ7s7kR3dRevdZw872LcJZE3kZzh?cluster=devnet) | 설계 2억원이 SEA에서 협력사 지갑으로 |
| 무증빙 요청은 돈이 나가지 않고 사유만 남는다 | [16번](https://explorer.solana.com/tx/4n72dKPLoaC7i1G8S5se8i9tKKKwRN11213WB3ubZxz3tFD2eG32AAk326LieJarGS4R7TEXND5tVnzN42YSVb1j?cluster=devnet) | 거래는 **성공**, 토큰 이동 없음. 사유 코드 6은 지급구간 계정에 기록 |
| 공정 확인은 확인 주체의 별도 거래로 남는다 | [13번](https://explorer.solana.com/tx/5ZPPRacZpNLQzP4oSAYo6X5zyqtWooaVrRtV2LP6LmgsEeBQsxBofRdLR6kENgoAV23rmEwDh7fthvoJ7qPUN8ZM?cluster=devnet) · [15번](https://explorer.solana.com/tx/4ssr6mv78xRUXP6isiPxA23JXUVzzi4UHrZX3tuMS3Xq98erAoeXCDX9mUFgHygXZdGWqVrQcGig7MiwigZjeBNp?cluster=devnet) · [20번](https://explorer.solana.com/tx/rVTscEonF8PyD5rBL9HZcJJKiKNC6QffbeBFPXeY4at2SRwRd7RJQAEMFPEWMeEPRLwHtPSWotFjHjRZtvgxg3h?cluster=devnet) | 검사기관, 감리인, 선주의 확인 |
| 이상 신호와 보류가 체인에 바로 남는다 | [22번](https://explorer.solana.com/tx/ntV2hS7pZHNpf4KtjCK4zctswbch9PWRUxTWBFsixQ9G8tq8SZ15jhniW6RTjTWbKDwuqadgPj1W2AGHWyjEeNr?cluster=devnet) · [23번](https://explorer.solana.com/tx/2zrEEtE6YvJVvm6Kkh77UjVWRCjzCPDziGVxPvuGLN7cdDUpjX8n2sGPR86gzj3At1NDmkRXaC1TrhYrxNZEoRkb?cluster=devnet) · [24번](https://explorer.solana.com/tx/39FDV9cJfGueabPyTA8aqrYtWFPVx3MyxtX53m5KbDVFcBdA97VXRQXCjNhGXXM5o94tYEqnu1rgjZ95KacxXo2G?cluster=devnet) | 보류 중 요청은 사유 1로 거절 |
| 검증 원가를 넘는 발행은 체인이 거절한다 | [33번](https://explorer.solana.com/tx/3SNwsHaHC4G1WvHhLibwcHQvuFb3ettCuX9ChFQFCMf8HkHuUEFpGMFsvY53nd6M47MLdfsvq8BFiYqTPiQUNG2M?cluster=devnet) | 거래 **실패**, 오류 6015 |
| 리스료가 SEA로 들어와 지분대로 분배된다 | [36번](https://explorer.solana.com/tx/2889scMwLvuSG7XHhPeSmjzvSh4KYtHGqSB1AD4ErzbpYJGKG5LfEfU6Rqr6jCuxtTQEqC1EknCMyTDz1PjkVNFJ?cluster=devnet) · [37번](https://explorer.solana.com/tx/5gwT6xTvugV97sVfB39aBJS1SD92vMVKet2p7KLxsurhDQxLH1epdNNP7yHmwgJWLiVbfedGbyJX5e6wbthxJwCX?cluster=devnet) · [38번](https://explorer.solana.com/tx/2XPQeBUwjYJwnGBbREuPWZXJh63R8MpdnBUL8DVXgN9UQnt7FFoh9TMo6U2Vi6mYSE3oVqq1HPsaNPEJ1PexxqWD?cluster=devnet) | 3,600만원 → 2,400만원·1,200만원 |
| 제한된 몫은 이전되지 않고, 미룬 분배금은 해소 뒤 지급된다 | [42번](https://explorer.solana.com/tx/3Y8upNDCLEu8u9Adhd2QkGr4uz7dRDrfm47ejtcr6HKvK8WhZp6LZchpZK4Q7KTXHwQz1v1BJDafyY7NByhgqAg2?cluster=devnet) · [49번](https://explorer.solana.com/tx/MhcvXDWvUyryyj8xBtQg2RAtmQi56n1UtNDpNmscDGc5KAdfzzdEmfZBxB2cAFXnynqpmuASfKsjSTcpuE85RNv?cluster=devnet) | 오류 6021, 이연분 500만원 지급 |

웹에서 보려면 `demo/index.html`을 열어 「Solana devnet · 실제 기록 보기」를 누르거나(11.19 SEA), https://guarantee.ai.kr/demo/ 를 엽니다.

## 데모 세 가지

| | 시나리오 | 실행 | 여는 곳 |
|---|---|---|---|
| 1 | 조선·해양기자재 협력사 선금 200억원, 14단계 | **Solana devnet 실행**(2026-11-19, 거래 25건) | [`demo/index.html`](demo/index.html) · [guarantee.ai.kr/demo](https://guarantee.ai.kr/demo/) |
| 2 | 선박 스크러버 개조 20억원, 공사 대금 통제 → 검증 원가 안 발행 → 리스료 분배, 15단계 | **Solana devnet 실행**(2026-12-05, 거래 49건, 검산 38/38) | [데모 영상](https://youtu.be/m6Tzv2OiEIw) · [`RUN.md`](runs/scrubber_2026-12-05/RUN.md) |
| 3 | 정부 교량 건설공사 선금, 사용계획서대로 집행하고 집행된 만큼 선금보증 노출을 덜어냄, 12단계 | 설계 시뮬레이션(브라우저 계산, devnet 미실행) | [`demo/bridge/index.html`](demo/bridge/index.html) · [guarantee.ai.kr/demo/bridge](https://guarantee.ai.kr/demo/bridge/) |

**1. 조선기자재 선금(SEA 층, devnet).** 보류 중에는 조건이 맞는 요청도 나가지 않고, 지급·거절이 사유와 통제계수와 함께 남습니다.

![조선기자재 선금 데모: SEA 상태, 미통제 금액, 지급구간 기록](docs/img/demo-advance-vault.jpg)

**2. 스크러버 개조(SEA 층 + 토큰 층, devnet).** 8단계: 검증 원가를 넘는 발행을 체인이 거절합니다(거래 33번, 오류 6015).

![스크러버 15단계 실행 화면 8단계: 발행 단위 B 발행, 넘는 발행은 거절](docs/img/run-scrubber-step8.jpg)

**3. 정부 교량 선금(설계 시뮬레이션).** 11단계: 지금 방식은 선금 50억원 전액이 정산 때까지 보증 노출로 남고, SEA 기록 기준으로는 확인된 집행 25억원을 덜어냅니다. 모든 기관과 금액은 가상입니다.

![정부 교량 건설공사 선금 데모 11단계: 보증기관 화면](docs/img/demo-bridge.jpg)

## 정부 선금 제도와 맞는 자리

계좌 기반의 정부 선금 제도를 온체인으로 옮기면 그대로 SEA와 맞습니다. 정부가 예금토큰 등으로 재정 지출을 시작한다면 SEA가 그 집행 수단이 될 수 있습니다. 이 특허는 「선금 제도 합리화 방안」(2026.2.25)보다 먼저 출원했습니다(우선일 2025.11.23).

| 정부 선금 제도(계약예규) | SEA |
|---|---|
| 사용계획서(제34조③) | 용도·한도·기간을 SEA 조건으로 고정 |
| 전용계좌(제34조③) | 계약마다 SEA 하나, 예치는 SEA로만 |
| 단계적 지급(제34조②⑦) | 요청마다 조건 확인, 한도 초과는 거절 |
| 사용내역 확인(제36조②) | 지급·거절이 사유와 함께 원장에 기록 |
| 하수급 배분(제36조④, 제38조①4) | KYC를 마친 협력사 지갑으로 직접 지급 |
| 반환청구·해지(제38조①2·6) | 이상 징후 시 보류·잠금으로 잔액 보전 |
| 제도에 없는 칸: 보증 심사 | 집행 기록으로 보증금액·요율·담보를 정함 |

SEA 기록을 확인 자료로 인정하는 규정은 아직 없습니다. 근거: 「선금 제도 합리화 방안」(2026.2.25), 「정부 입찰·계약 집행기준」(2026.8.25 개정).

## 구조 한눈에

```mermaid
flowchart LR
  O["발주자"] -- "선금 예치" --> V[("계약별 SEA<br/>PDA")]
  C["수급자"] -- "지급 요청과 증빙 참조값" --> V
  V -- "조건 7종 통과" --> P["협력사 지갑<br/>KYC 완료"]
  V -- "지급, 거절, 보류를 사유와 함께" --> R[("집행 기록")]
  K["확인 주체<br/>검사기관, 감리, 선급"] -- "확인 서명" --> R
  R --> G["보증기관"]
  R --> B["은행"]
  R --> S["신탁, 증권사"]
```

- **SEA가 하는 일**: 용도, 용도별 한도, 집행 기간, 수취처를 조건으로 고정하고, 요청마다 판정해 지급하거나 사유를 남깁니다. 이상 징후가 있으면 보류·잠금으로 잔액을 보전합니다.
- **SEA가 하지 않는 일**: 공정을 검사하지 않고, 보증을 하지 않습니다. 확인은 확인 주체가, 보증은 보증기관이 합니다.
- **금융기관이 얻는 것**: 같은 기록을 직접 읽습니다. 은행은 대출과 지급보증에, 보증기관은 한도와 요율에, 신탁·증권사는 발행 한도(검증 원가)에 씁니다.

## 30초 요약

- **권리.** SEA 층은 등록특허 제10-3048854호의 실시예이고, 토큰 층은 특허출원 중입니다.
- **한 문장.** 계약 하나마다 SEA 하나. 조건을 모두 통과한 지급만 나가고, 거절도 사유와 함께 체인에 남습니다. 지급마다 위험노출액(SEA가 아직 통제하지 못한 돈)이 체인에서 바로 읽힙니다.
- **보증기관에 주는 숫자.** 위험노출액 = 총 예산 − Σ(지급액 × 통제계수). 보증기관과 은행은 이 숫자로 한도와 요율을 정합니다. Guarantee.ai는 돈을 맡지 않고, 보증을 팔거나 중개하지 않습니다.
- **devnet 실행 두 번.**
  - 2026-11-19: SEA 층 단독, 조선기자재 선금 200억원 14단계, 거래 25건.
  - 2026-12-05: SEA 층과 토큰 층, 스크러버 개조 20억원 15단계, 거래 49건, 검산 38/38 일치.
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
| PDA SEA(계약마다 하나) | 시드 "vault" + 발주자 + SEA 번호. 개인 키가 없는 계약별 SEA | `create_vault` |
| PDA SEA 토큰 계정 | SEA가 소유한 토큰 계정. 프로그램 서명으로만 지급 | `request_payment` |
| 지급구간(Segment) 계정 | 지급·거절마다 하나씩 생겨 사유 코드, 통제계수, 통제범위 기여액을 담음 | 11.19 실행 10건(지급 5, 거절 5) |
| 거절을 성공 거래로 기록 | 조건이 어긋나도 거래를 되돌리지 않고 돈만 내보내지 않음. 거절이 감사 기록으로 남음 | 11.19 거절 5건, 12.05 거절 2건(사유 6, 1) |
| 상태머신 | 활성 ↔ 보류, 잠금(되돌릴 수 없음). 보류·잠금의 근거 구간은 통제계수 0 | 11.19 9·11·13단계, 12.05 23·25번 |
| SPL 토큰 | SEA를 만들 때 지킬 결제 토큰을 정하고, 다른 토큰은 거절(`WrongMint`) | 테스트 결제 토큰 |
| 계정 직접 판독 | 웹이 IDL 없이 Anchor 판별자 + Borsh로 명령을 만들고 계정을 읽음 | `app/test/xcheck.mjs` 7/7 |
| 두 프로그램 결합 | 토큰 층 프로그램이 SEA 계정을 읽어 발행·이전을 판단하고, 읽은 계정의 소유 프로그램을 확인 | 12.05 실행 49건 |

## 무엇을 푸는가

계약 대금은 선금으로 먼저 나가고, 계약 밖으로 새면 공정이 멈추고 협력사 대금이 끊깁니다. 2026년 7월부터 국내 공공계약은 선금의 일부를 먼저 주고 이행이 확인되면 나머지를 줍니다. 남은 질문은 그 확인을 누가, 언제 하느냐입니다.

이 SEA는 돈이 움직이는 순간에 확인합니다. 그리고 그 결과를 보증기관과 은행이 쓰는 숫자(위험노출액)로 남깁니다. 계약담당공무원이 선금 사용내역과 하수급 배분을 증빙 서류로 대조하던 일도 SEA 기록 조회로 할 수 있어, 확인 업무가 줄어듭니다(그 기록을 확인 자료로 인정하는 규정은 아직 없습니다).

## 자주 받는 질문

**에스크로와 무엇이 다른가요?**
에스크로는 돈을 맡아 두는 그릇입니다. SEA는 집행을 코드로 통제하고, 그 기록을 금융기관에 잇습니다. 조건부 지급에서 끝나지 않고, 거절·보류·확인까지 보증기관과 은행이 심사에 쓰는 기록으로 남깁니다.

**위험노출액이 줄면 보증 위험이 없어지나요?**
아닙니다. 위험노출액은 「SEA가 아직 통제하지 못한 돈」을 세는 보수적 지표일 뿐입니다. 조건대로 지급됐더라도 공사가 끝나지 않을 위험, 하자, 확인이 거짓일 위험은 남고, 그 잔여 위험을 보증기관이 인수합니다. SEA가 바꾸는 것은 사고가 났을 때의 손실 크기와, 문제를 알게 되는 시점입니다. SEA 잔액도 사고 때 환급 재원이 되는지 법적 구성이 확정되기 전에는 노출에 넣어 셉니다.

**오라클·검수·감리 대책이 있나요? 증빙이 가짜면요?**
세 겹으로 답합니다.
1. 역할 분리: SEA는 검사하지 않습니다. SEA가 보는 것은 증빙 참조값(32바이트 해시)이 붙었는지이고, 공정 확인은 수급인이 아닌 확인 주체(검사기관, 감리, 선급)의 서명으로 받습니다. 토큰 층은 확인이 붙은 지급만 검증 원가로 셉니다.
2. 책임 추적: 누가 언제 무엇을 확인했는지가 거래로 남아 바꿀 수 없습니다(위 표의 13·15·20번).
3. 잔여 위험은 보증: 그래도 확인이 거짓일 위험은 남고, 그 몫을 보증기관이 인수합니다. 그래서 SEA만으로 끝나지 않고 보증이 붙습니다.

12.05 실행의 확인 주체는 가상 역할입니다.

**Guarantee.ai는 보증회사인가요?**
아닙니다. 돈을 맡지 않고, 보증을 팔거나 중개하지 않습니다. 보증할지와 요율은 보증기관이 정합니다.

**SEA 층 소스는 있는데 토큰 층 소스는 왜 없나요?**
특허출원 중이고 출원공개 전입니다. 프로그램 주소, 실행 기록, 결과만 공개했습니다. SEA 층은 등록특허의 실시예라 소스까지 공개합니다.

**메인넷은 언제인가요?**
외부 보안 감사, 운영 키 다중 서명, 업그레이드 권한 정리가 먼저입니다. 그 뒤 계약 한 건을 시험 토큰으로 시범 운영하는 것이 다음 단계입니다(제안 단계, 정해진 상대 없음).

## 기대 효과

계량한 수치는 없고, 구조에서 기대하는 효과입니다. SEA 기록을 확인 자료로 인정하는 규정은 아직 없습니다.

| 효과 | 왜 생기는가 |
|---|---|
| 선금 유용 차단 | 선금이 등록한 협력사와 허용된 용도로만 집행됩니다 |
| 허수 입찰 배제 | 선금 수령만 노린 입찰은 실익이 없어집니다 |
| 보조금 부정수급 차단 | 같은 구조를 보조금 집행에 쓰면 목적 외 사용이 집행 단계에서 막혀 사후 환수 부담이 줄어듭니다(제안 단계) |
| 프로젝트 금융의 적기성 | 보증·대출 심사가 집행 기록을 그대로 써서 자금이 공정에 맞춰 공급됩니다 |
| 하도급 대금 보호 | 협력사 지갑 직접 지급으로 체불과 연쇄 부도 위험이 줄어듭니다 |
| 성실 기업의 금융 비용 절감 | 검증된 이행 실적으로 보증료와 담보 부담이 가벼워집니다 |
| 행정·감사 비용 절감 | 사용내역과 하수급 배분 확인을 서류 대신 기록 조회로 합니다 |

## 확장 방향

데모 범위 밖이고 설계 방향입니다. 출원 전이거나 출원공개 전인 구성은 효과만 적습니다.

- **리스료 납부**: 리스채권 토큰증권의 신용도는 리스료를 내는 수요처의 신용이 정합니다. 수요처가 받을 대금에서 리스료를 우선 충당하고, 다음 회차분을 적립하고, 부족하면 보증기관과 증권사에 즉시 알립니다. 리스료 수납과 지분 분배는 12.05 실행에 있습니다(36~38번, 44~46번).
- **토큰증권에 닿는 세 지점**: 발행 전에는 공정 확인이 선매입 자금 대출의 인출 조건이 되고, 발행 때는 청약 대금을 확인된 공정만큼만 집행하며, 운영 중에는 수요처가 다른 계약에서 받는 대금을 리스료에 연결합니다.
- **AI 에이전트 경제**: 에이전트가 기업을 대신해 결제할 때 위임 범위(용도·한도·수취처)를 SEA 조건으로 고정하면, 범위 밖 지출은 집행되지 않고 금융기관은 그 거래에 보증과 여신을 붙일 근거를 얻습니다(특허출원 중).
- **수출 대금과 공공 조달**: 스테이블코인으로 받은 수출 대금, 원화 토큰으로 집행되는 정부 발주 선금에 같은 SEA를 씁니다. 국내 규정 정비가 전제입니다.

## 부산과의 연관성

- **협력사.** 부산에는 조선기자재 산업 기반과 선박 수리 경험이 쌓여 있습니다. 선금이 계약대로 협력사까지 가는지를 확인하는 SEA의 첫 쓰임새가 여기 있습니다. 11.19 실행은 조선기자재 선금, 12.05 실행은 부산 선박의 스크러버 개조 시나리오입니다(회사·선박은 가상).
- **금융.** 부산에는 정책금융기관의 해양금융 부서와 거래소·예탁결제 인프라가 함께 있습니다. SEA 기록(위험노출액, 검증 원가)을 읽을 보증기관·은행·증권사가 같은 도시에 있습니다.
- **토큰증권 실증.** 선박 탈황장치(스크러버) 금융리스채권을 토큰증권으로 내는 실증이 2026년 부산에서 진행됐습니다. 그 실증이 남긴 숙제 가운데 설비를 먼저 사는 구간의 위험과 발행 준비 시간을 줄이는 데 SEA 기록을 씁니다. 자산보유자 자격은 SEA가 풀지 못하는 제도 과제입니다.
- **다음 단계(제안).** 외부 보안 감사와 운영 키 다중 서명을 마친 뒤, 부산의 기자재·수리조선 계약 한 건을 시험 토큰으로 시범 운영합니다. 정해진 상대는 아직 없습니다.

## SEA 프로그램 (등록특허 제10-3048854호)

`programs/contract_vault/src/lib.rs` · Anchor 0.29 · 명령 7개, 프로그램 계정 3종(Vault, Payee, Segment)과 SEA 토큰 계정

| 명령 | 누가 | 하는 일 |
|---|---|---|
| `create_vault` | 발주자 | 계약서에서 뽑은 파라미터(총 예산, 허용 카테고리, 카테고리별 한도, 집행기간, 계약서 해시)로 SEA와 SEA 토큰 계정을 만든다 |
| `fund` | 발주자 | 선금을 SEA 주소로 예치한다(총 예산 이내) |
| `register_payee` | 수급자 | 지급대상 후보(협력사 지갑)를 등록한다 |
| `approve_kyc` | 운영자 | KYC를 마친 협력사를 화이트리스트에 올린다 |
| `request_payment` | 수급자 | 조건을 모두 만족하면 지급하고, 아니면 거절 사유를 지급구간 기록에 남긴다 |
| `set_state` | 운영자 | 활성 ↔ 보류, 잠금. 사유 구간을 넘기면 그 구간의 통제계수를 0으로 한다 |
| `flag_anomaly` | 운영자 | 이상신호가 검출된 구간의 통제계수를 0.5로 낮춘다 |

### 판정 순서와 사유 코드

| 코드 | 사유 |
|---|---|
| 0 | 지급 |
| 1 | SEA가 활성상태가 아님(보류·잠금) |
| 2 | 집행기간 밖 |
| 3 | 화이트리스트에 없음(미등록 또는 KYC 전) |
| 4 | 허용되지 않은 카테고리 |
| 5 | 카테고리 한도 초과 |
| 6 | 증빙이 필요한 카테고리인데 오프체인 증빙 참조값(32바이트 해시)이 없음 |
| 7 | SEA 잔액 부족 |

### 위험노출액

```
통제범위 내 금액 = Σ (지급구간 금액 × 통제계수)
  통제계수 1   : 활성상태에서 조건을 모두 만족해 지급되고 통제범위에 남은 구간
  통제계수 0.5 : 그 가운데 이상신호가 검출된 구간
  통제계수 0   : 미집행분, 보류·잠금의 근거가 되어 통제범위를 벗어난 구간
위험노출액 = 총 예산 − 통제범위 내 금액
```

## devnet 실행 기록

### ① SEA 층 단독 · 조선기자재 선금 200억원 14단계 (2026-11-19)

| 항목 | 값 |
|---|---|
| 프로그램 | [`3Xt2VczMskvymWUzv8qMGfoQ1mERn6PFNN1FAutFA4Ug`](https://explorer.solana.com/address/3Xt2VczMskvymWUzv8qMGfoQ1mERn6PFNN1FAutFA4Ug?cluster=devnet) |
| 시나리오 SEA | [`DQuLTN6FuGws5HHsaWA2jPeydVWvngWztJCNCRyhh5c9`](https://explorer.solana.com/address/DQuLTN6FuGws5HHsaWA2jPeydVWvngWztJCNCRyhh5c9?cluster=devnet) |
| 거래 | 25건(준비 11 + 시나리오 14) — [`runs/devnet_run_2026-11-19.txt`](runs/devnet_run_2026-11-19.txt) |
| 결과 | 예치 200억원, 집행 100억원, 통제범위 내 80억원, 위험노출액 120억원, 거절 5건(사유 6·3·5·1·1), SEA 잠금 |

### ② SEA 층 + 토큰 층 · 스크러버 개조 20억원 15단계 (2026-12-05)

| 프로그램·계정 | 주소 |
|---|---|
| SEA 층 프로그램 (11.19 배포분 그대로) | [`3Xt2VczMskvymWUzv8qMGfoQ1mERn6PFNN1FAutFA4Ug`](https://explorer.solana.com/address/3Xt2VczMskvymWUzv8qMGfoQ1mERn6PFNN1FAutFA4Ug?cluster=devnet) |
| 토큰 층 프로그램 (특허출원 중, 소스 비공개) | [`2TPWvTAZb56eRjvTUJfkakqa7NMABpUMsactGQmpYpKW`](https://explorer.solana.com/address/2TPWvTAZb56eRjvTUJfkakqa7NMABpUMsactGQmpYpKW?cluster=devnet) |
| SEA | [`EpUPxT7pFVXdC85XfgZzdPqXUxAp8bbZ2SdqgZxNV46H`](https://explorer.solana.com/address/EpUPxT7pFVXdC85XfgZzdPqXUxAp8bbZ2SdqgZxNV46H?cluster=devnet) |
| 결제 토큰 (테스트, 1단위 = 1원) | [`4Kq4viVrv1nEBhvgRXhKGCvY5pDi9sAzGMU5e2V8rb2U`](https://explorer.solana.com/address/4Kq4viVrv1nEBhvgRXhKGCvY5pDi9sAzGMU5e2V8rb2U?cluster=devnet) |

| 단계 | 구간 | 일어난 일 | 체인에 남은 결과 | 거래 |
|---:|---|---|---|---|
| 0 | 준비 | 테스트 결제 토큰, 토큰 계정, 시연 잔액 | 준비 완료 | [1](https://explorer.solana.com/tx/4UQTpK6Nxy7SUMPXX5KtBmmSh8tXXjwrsj7ductcPLbKqfEF19fXLJG4iD4yBshkQ9bccBtKRFCVEEk137hfZnkH?cluster=devnet) · [2](https://explorer.solana.com/tx/sDVmCGFbpap3QSDHxyvvxxXzpFdetk4BYkS9MYFK3z91sKTMaT48KQVbdWYRiRrnPRc5JBs9mrtKDSDWVUGd1YK?cluster=devnet) · [3](https://explorer.solana.com/tx/343RgVZ11ahXHGpYBwKKDkYP2WRVA7x6qdniipmqVwur5bbdCq8pyK48zXyFBqM7Nps2LcfUd6opwiwrZ5yMV92G?cluster=devnet) · [4](https://explorer.solana.com/tx/3FfmFMeJQ979gQGWsxYtHiFB87QAVE2RJSq2K9pU9gxM6uwBfKNbmHZX8c5jaQFjjGL81Vu4Gabn7y6sQCLfFeU3?cluster=devnet) · [5](https://explorer.solana.com/tx/4Z6V4UJFozwjq3kvZJkuvkVYhvggXHbyheNT6e7r2HNY8eLM4ohbRJHxKmTjK8tDCspxR5Nk7G6M8WNtt8vpd3kK?cluster=devnet) · [6](https://explorer.solana.com/tx/DDyh7u6BVuDnLPoYZ3yMeHcFvToHAveD6GXqtiY7bf3dK6qiFHgepAJHHph67JdTCkR6TCEsNyZCttVLGCWmhCR?cluster=devnet) |
| 1 | 공사 전 | SEA 개설·20억원 예치, 협력사 2곳 KYC, 토큰 층 개설 | SEA 잔액 20억원 | [7](https://explorer.solana.com/tx/4pdRazmQsoXeCi7pumRP73tB5a3aNsy1uHDdEd72DdbDZzUwUWGvLCnKd7hVUD2bWqxeMqdNB38ZnXgGrt8vFPbP?cluster=devnet) · [8](https://explorer.solana.com/tx/5pwnk4vgsMy6AkHiFFBjg969hVz4BZuqMNi2gJFVgJ24Ax7UxVePDg1mUMH5AB5fhG9qguhs4NKU8j4VGFSLn2Xz?cluster=devnet) · [9](https://explorer.solana.com/tx/4YHvLBLiTbgDJYhz7ZU9HACdBPsdxVJGsr8Fr6vgQ7VgSzYuY7yYe1DanSwDU1wb4LXskSPVEgtvC9Qswtx4dS7q?cluster=devnet) · [10](https://explorer.solana.com/tx/3MsL9t2U1vMJo1LwrZ2x9roapXoc6beMXNnS7rQySQ6AUCzAd5WwvpYfGJC9egghH4hnHzLa6WGoVQXrfDetuxkR?cluster=devnet) · [11](https://explorer.solana.com/tx/3qhPWQpToVLFQsZocrZJxzEQ4UEfAHGbMkUMaKH2Z4keKK2AiLZXAEGQGNWQRdJSxnVQyXdKFvpXJ8k1QcXaDLBa?cluster=devnet) |
| 2 | 공사 중 | 설계 2억원 지급 → 검사기관 확인 | SEA 잔액 18억원 · 검증 원가 2억원 | [12](https://explorer.solana.com/tx/524rRSu9bASu3GvxVCg9ceEtqBgceKcixzoVXyd7TVAMpSFZtWve5bbQ9E9WHZ7s7kR3dRevdZw872LcJZE3kZzh?cluster=devnet) · [13](https://explorer.solana.com/tx/5ZPPRacZpNLQzP4oSAYo6X5zyqtWooaVrRtV2LP6LmgsEeBQsxBofRdLR6kENgoAV23rmEwDh7fthvoJ7qPUN8ZM?cluster=devnet) |
| 3 | 공사 중 | 제작 1차 4억원 지급·확인, 제작 2차를 증빙 없이 요청 | SEA 잔액 14억원 · 검증 원가 6억원 · SEA 거절(사유 6) | [14](https://explorer.solana.com/tx/2YGigMjb6FdB43r1eAsWv2vZkE3jw1xok1uMPKzuQ8SPPSUYYY5bFNLZ1Yfj63FzyCct5dwM2M5iBJNsi4dUixih?cluster=devnet) · [15](https://explorer.solana.com/tx/4ssr6mv78xRUXP6isiPxA23JXUVzzi4UHrZX3tuMS3Xq98erAoeXCDX9mUFgHygXZdGWqVrQcGig7MiwigZjeBNp?cluster=devnet) · [16](https://explorer.solana.com/tx/4n72dKPLoaC7i1G8S5se8i9tKKKwRN11213WB3ubZxz3tFD2eG32AAk326LieJarGS4R7TEXND5tVnzN42YSVb1j?cluster=devnet) |
| 4 | 공사 중 | 제작 2차 4억원(증빙)·운송 2억원 지급, 감리인·선주 확인 | SEA 잔액 8억원 · 검증 원가 12억원 | [17](https://explorer.solana.com/tx/5ENpJAygaVuprF9zTw4EeEEJyDz8xkxNFu3aePv4p3dezF5mcTH4DLfZuEve7Y3VDnmo7wAijRYBGqdEYv1j2Z5Y?cluster=devnet) · [18](https://explorer.solana.com/tx/2KuN1U1asisp4TZQaHw1bmNXS4K7QVdb6zuNSwJJUNNYDmtqrc7NA7gdPMxn5koErr1NpWKXv1psRtv9LSS8HWCg?cluster=devnet) · [19](https://explorer.solana.com/tx/383PLRCpBVSndceS24A5psjLpV3dSoAAJFv9Eb3SNNetTzyfnfjh5Q8JWZcpay5Vq5JJG3V46f8G1W5Fc8AdiwNX?cluster=devnet) · [20](https://explorer.solana.com/tx/rVTscEonF8PyD5rBL9HZcJJKiKNC6QffbeBFPXeY4at2SRwRd7RJQAEMFPEWMeEPRLwHtPSWotFjHjRZtvgxg3h?cluster=devnet) |
| 5 | 공사 중 | 설치 1차 3억원 지급 → 이상 신호 → SEA 보류, 보류 중 요청 | SEA 잔액 5억원 · 보류 · SEA 거절(사유 1) | [21](https://explorer.solana.com/tx/tM3aG6zMmmiuhpYgDgZ9XLyVSmqZHbEe3phg8vt4R24X6Up1TKX4idijrv9sj8FmTQMfW9xdgxvRPqx9ZiZGPTH?cluster=devnet) · [22](https://explorer.solana.com/tx/ntV2hS7pZHNpf4KtjCK4zctswbch9PWRUxTWBFsixQ9G8tq8SZ15jhniW6RTjTWbKDwuqadgPj1W2AGHWyjEeNr?cluster=devnet) · [23](https://explorer.solana.com/tx/2zrEEtE6YvJVvm6Kkh77UjVWRCjzCPDziGVxPvuGLN7cdDUpjX8n2sGPR86gzj3At1NDmkRXaC1TrhYrxNZEoRkb?cluster=devnet) · [24](https://explorer.solana.com/tx/39FDV9cJfGueabPyTA8aqrYtWFPVx3MyxtX53m5KbDVFcBdA97VXRQXCjNhGXXM5o94tYEqnu1rgjZ95KacxXo2G?cluster=devnet) |
| 6 | 공사 중 | 활성 복귀, 설치 2차 3억원·시운전 2억원 지급과 확인 | SEA 잔액 0원 · 검증 원가 20억원 | [25](https://explorer.solana.com/tx/5K9USpwERnJtiZ7VdjEFThkh52ryQFKcCDJWwWqasknwEStc2WFhPZw8PmXPAvunjor4E9VZXevHjkuhCJb5nr99?cluster=devnet) · [26](https://explorer.solana.com/tx/3w7bdYQ6Nt6UEXkUA16LcS5dvHUYxy2B2PQM3QBH49D7Q8HxYbdenpeQGYq7hEwVYbnuD8QKCPbhmuAuNKzt5Yvs?cluster=devnet) · [27](https://explorer.solana.com/tx/4T9LcuGR7hZd7qCKFKJGmGmREzTeLzHU1WhZChQEw9yG1k9DZ74GoNd67sT7dMryv3cwcVn2Pw5gXe2Y53qSXK8i?cluster=devnet) · [28](https://explorer.solana.com/tx/3hN3EVgWnP5XPDDa2WPEZtFXjV4WwxBa2xnMyj4PskY2AJCCBaS39cSHdJse8Rt9joNahRMEGLdvShBoA1izpYjU?cluster=devnet) · [29](https://explorer.solana.com/tx/2m5bFEq3CLZssai8CmAXxknatBumyLJEcms6wTMmBeDqSqx7kVPpfLuHJ2HMi69p25ogoMxQibTEmpV92FYCxzwa?cluster=devnet) · [30](https://explorer.solana.com/tx/53MhEsvbHJpanw9zNuh3uP9THGQJaVSSwMeuaJq4XwPFUiCkUQgFZFkJMLsXHAic62s2X2U1RK4yHLBuoCkQYaRB?cluster=devnet) |
| 7 | 완공일 발행 | A 발행 | A 120,000개(발행액 12억원) · 발행 대금 12억원 리스사 회수 | [31](https://explorer.solana.com/tx/5YZ9vzDmT3dqKDoexw3hSDdFtVb3zswRKdHwznsry9s6mGexg56VJF397wbxuDa4t9Pb39VmFgHyHKDXqj6ojPkf?cluster=devnet) |
| 8 | 완공일 발행 | B 발행, 원가를 넘는 추가 발행 시도 | B 60,000개(발행액 6억원) · 회수 누계 18억원 · 체인 거절(오류 6015) | [32](https://explorer.solana.com/tx/553Me9DDdcYG9wfweuapSi3jz1BcFpNCTx1RQjDCXTNfs5daKCFKWt4NogpLonVvvVxj5yMhEktodg8GmHpPuHq?cluster=devnet) · [33](https://explorer.solana.com/tx/3SNwsHaHC4G1WvHhLibwcHQvuFb3ettCuX9ChFQFCMf8HkHuUEFpGMFsvY53nd6M47MLdfsvq8BFiYqTPiQUNG2M?cluster=devnet) |
| 9 | 운항 | 2차 유통 | A 50,000개(투자자1 → 투자자2) · B 12,000개(기관 X → 기관 Y) | [34](https://explorer.solana.com/tx/4m1r2RFLidN7DqjWvobiiGSsCGH3iedgsvNiB8e6DPiTf1K2vBQfAmKhBZNyshsakdbF5Cpbk9LEs2SdMqi4Zng9?cluster=devnet) · [35](https://explorer.solana.com/tx/3Pzd9yzi94cg6kQYvvsDY5oqx7B2z74Na7MKwu4h7eVETAT7Yvs8ECvgsL2JYZzfUEtWu4ZxAT9494Zhd1V6AVkY?cluster=devnet) |
| 10 | 운항 | 리스료 3,600만원 입금·분배 | A 보유자 2,400만원 · B 보유자 1,200만원 | [36](https://explorer.solana.com/tx/2889scMwLvuSG7XHhPeSmjzvSh4KYtHGqSB1AD4ErzbpYJGKG5LfEfU6Rqr6jCuxtTQEqC1EknCMyTDz1PjkVNFJ?cluster=devnet) · [37](https://explorer.solana.com/tx/5gwT6xTvugV97sVfB39aBJS1SD92vMVKet2p7KLxsurhDQxLH1epdNNP7yHmwgJWLiVbfedGbyJX5e6wbthxJwCX?cluster=devnet) · [38](https://explorer.solana.com/tx/2XPQeBUwjYJwnGBbREuPWZXJh63R8MpdnBUL8DVXgN9UQnt7FFoh9TMo6U2Vi6mYSE3oVqq1HPsaNPEJ1PexxqWD?cluster=devnet) |
| 11 | 운항 | 설치 하자 1.5억원(보상금 입금을 대금 반환으로 기록) | 초과담보가 흡수, 이전 제한 없음 · SEA 잔액 1.5억원 | [39](https://explorer.solana.com/tx/48iNG3iNFDqA6TftZJpt8UNMwhYodE4fE691UoYUt5cKTiPy9GETSjBoM4d5EYzgWHdYjrwevdph9LA5Fr4Jbp9W?cluster=devnet) |
| 12 | 운항 | 추가 하자 3억원(확인 취소로 기록) | 남은 초과담보 0.5억원을 넘는 2.5억원 → B 25,000개 이전 제한 | [40](https://explorer.solana.com/tx/64qjjfJRVPaoGoLADP9Dg3hFSZ6xp54Hb8G5a1dnDtsnSw7yfr5oHgLWZVNDoJ6xxqEfXLvUUySeJw6e9poE2Dyx?cluster=devnet) |
| 13 | 운항 | 제한된 몫을 넘는 이전 시도, 제한 밖 이전 | 체인 거절(오류 6021) · B 20,000개 이전 | [41](https://explorer.solana.com/tx/5PE6jii2wCAXSPZe79Ubrvxvu8EEh2NX9DQCq5caJKPrfu8hDGC7UnJNjWDWHS8McmYuX1iPuvwUrKg1Xk8NsVNT?cluster=devnet) · [42](https://explorer.solana.com/tx/3Y8upNDCLEu8u9Adhd2QkGr4uz7dRDrfm47ejtcr6HKvK8WhZp6LZchpZK4Q7KTXHwQz1v1BJDafyY7NByhgqAg2?cluster=devnet) · [43](https://explorer.solana.com/tx/5wcmobVy9yaKAZWctA4kA82JV4PQoNq5RFXcRAq2mCvWv5XtWpThowmHpaEQnpuUgdpijg3ebiwDUCjLq7Bgmcgp?cluster=devnet) |
| 14 | 운항 | 리스료 3,600만원 입금·분배 | A 2,400만원 · B 700만원 지급, 제한된 몫 500만원 이연 | [44](https://explorer.solana.com/tx/49UUc7WNHwtshmKGYzUj6zizHnTJnFVrn1Qq1xR7r6hTeyGuJ8T432oSic9pNhUwfHZhczK1uq7ydbCiPfxwrGv5?cluster=devnet) · [45](https://explorer.solana.com/tx/saoahUxLiZzRTzxcUoRn5WmS4Hnhj9WscYPirCXiU8EknezEet1x6zCK4RtKogxzUCZSX8pAGww8xeUEY5ggXGZ?cluster=devnet) · [46](https://explorer.solana.com/tx/3aYpdkrRgdrABHKphiPdt82kCgu8biUonA4ZN5t7HbuJHdE7qCL321GcmVJ99BN1ybHCjcnncZLKGNFqUVRtB6EY?cluster=devnet) |
| 15 | 운항 | 감리인 재확인 → 이전 제한 해제 | 이연분 500만원 지급 | [47](https://explorer.solana.com/tx/52Jp5yVwAZYJqL5CWHwXHNTousJSNuT4h8j3oRZQJcerhZbR6EszDyDP8XWYvEsyiLanHgHgpn8Kq4udQ2p26cmp?cluster=devnet) · [48](https://explorer.solana.com/tx/5VBkXgqP2yypRHjrMeC8uZtZdGexTUikUKHdVp8fojtkTeYJPm6AwnQLWDb3YuDWkS5GAhxCm5pXrDCtu9XrFKa7?cluster=devnet) · [49](https://explorer.solana.com/tx/MhcvXDWvUyryyj8xBtQg2RAtmQi56n1UtNDpNmscDGc5KAdfzzdEmfZBxB2cAFXnynqpmuASfKsjSTcpuE85RNv?cluster=devnet) |

| 끝난 뒤 | 값 |
|---|---|
| 거래 | 49건 (전체 표: [`RUN.md`](runs/scrubber_2026-12-05/RUN.md)) |
| SEA | 집행 20억원, 잔액 1.5억원(하자 보상금 반환분) |
| 발행 | 발행액 18억원(A 12억원 · B 6억원), 대금은 리스사로 회수 |
| 리스료 | 3,600만원씩 2회 수납·분배, 이연분 500만원 해소 뒤 지급 |
| SEA 거절 (성공 거래로 기록) | 2건: 사유 6(증빙 없음), 사유 1(보류 중) |
| 체인 거절 (실패 거래) | 2건: 오류 6015(원가 초과 발행), 오류 6021(제한된 몫 이전) |
| 검산 | 단계마다 체인 계정을 다시 읽어 38/38 일치 |

11·12단계는 실행 당시 하자보수보증 보상금 입금을 대금 반환 명령으로, 추가 하자를 확인 취소 명령으로 기록했습니다. 거래 번호를 누르면 Solana Explorer가 열립니다.

공사 중에는 SEA가 단계마다 돈을 지키고, 완공일에는 검증 원가 안에서만 토큰증권을 냅니다.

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
node test/live.mjs                        # devnet을 직접 읽어 실행 기록과 대조(지갑 없음)
python3 test/e2e.py                       # 화면 점검(시나리오 14단계, devnet 판독, 모바일 넘침, 오류)
```

위 시험 가운데 단위 시험, 웹 인코딩 대조, devnet 원본 판독, 데모 빌드는 올릴 때마다 GitHub Actions가 다시 돌립니다([tests](https://github.com/jasonpark204/guarantee-ai-solana/actions/workflows/ci.yml), 2026-12-09 추가).

| 시험 | 결과(2026-12-06 다시 실행) |
|---|---|
| 단위 시험 `cargo test` | 7/7 통과: 조건별 거절, 조건 충족 시 지급, 한도에 이미 쓴 금액 반영, 증빙이 필요 없는 카테고리, 통제계수에 따른 노출액, 계정 크기와 직렬화 일치, 프로그램 ID |
| 웹 인코딩 대조 `xcheck.mjs` | 명령 7종 7/7 바이트 일치, 계정 3종 필드 순서대로 판독 |
| devnet 원본 판독 `readcheck.mjs` | 11.19 SEA 계정 원본을 같은 값(집행 100억원, 통제 80억원, 거절 5건, 잠금)으로 읽음 |
| devnet 15단계 검산 | 단계마다 체인 계정을 다시 읽어 38/38 일치(12.05) |
| devnet 대조 `live.mjs` | 두 프로그램 실행 가능, 12.05 거래 49/49건 기록과 일치, 11.19 계정 22/22개 원본과 바이트 일치(2026-12-09) |

## 한계 (정직하게)

- devnet과 테스트 토큰으로만 돌렸습니다. 실제 지급 서비스가 아닙니다.
- 원화 결제 수단은 아직 체인 위에 없습니다. 원화 스테이블코인 법안은 국회에 있고, 예금토큰은 정부 국고 집행 실증 단계입니다. SEA는 만들 때 지킬 토큰을 정하므로, 원화 토큰이 열리면 그 토큰을 넣습니다.
- 운영자 키 하나가 KYC 승인, 이상신호, 상태 변경을 맡습니다. 데모에서는 지갑 하나가 발주자·수급자·운영자 세 역할을 합니다. 실제 운용에서는 각자 서명하고, 운영자 권한은 인가 기관과 다중 서명으로 나눠야 합니다.
- 프로그램의 업그레이드 권한을 없애지 않았습니다(devnet 시연용). 토큰 층은 배포 지갑 `A27vq…Z9Kne`이 권한을 가진 것을 탐색기에서 확인했습니다(12.06).
- SEA는 증빙의 32바이트 해시가 있는지만 확인합니다. 증빙 내용이 참인지는 체인 밖 확인 주체의 몫입니다.
- 외부 보안 감사는 받지 않았습니다.
- 데모의 보증기관 패널(위험점수, 보증료율, 담보 수준)은 시연값입니다. 실제 인수와 요율은 각 보증기관의 심사를 따릅니다.

## 데모 화면 쓰기

- `demo/bridge/index.html`: 정부 교량 건설공사 선금 12단계. → 키로 넘깁니다(설계 시뮬레이션, devnet 미실행).
- `demo/index.html`을 브라우저로 엽니다.
- **시뮬레이션**: 지갑 없이 SEA 프로그램과 같은 규칙으로 재현합니다. 「SEA 만들기」 → 「다음 단계 실행」을 차례로 누르거나 「자동 재생」을 누릅니다.
- **Solana devnet · 실제 기록 보기**: 지갑 없이 11.19 SEA를 읽어 지급구간, 거절 사유, 위험노출액을 그대로 보여 줍니다. SEA와 지급구간마다 Solana Explorer 링크가 붙습니다.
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
| `programs/contract_vault/` | SEA 프로그램 소스와 시험. devnet에 배포한 소스와 같습니다 |
| `app/` | 웹 데모 소스(시뮬레이션 + devnet 모드), 번들 스크립트, 대조 시험 |
| `demo/index.html` | 바로 여는 데모 화면(스크립트를 한 파일에 담음) |
| `demo/bridge/index.html` | 정부 교량 건설공사 선금 데모(설계 시뮬레이션, 한 파일) |
| `docs/img/` | README의 화면 그림 |
| `.github/workflows/ci.yml` | 자동 시험(단위 시험, 인코딩 대조, 계정 판독, 데모 빌드) |
| `.github/workflows/devnet.yml` | devnet 대조(`app/test/live.mjs`)를 올릴 때마다 실행 |
| `playground/client.ts` | Solana Playground에서 14단계를 devnet에 실행하는 클라이언트 |
| `runs/` | devnet 실행 기록(거래 서명·Explorer 링크), 11.19 SEA 계정 원본, 12.05 15단계 기록 |

## For reviewers (English)

**Why.** To make the most of what blockchains do well to connect traditional financial institutions, and to open more financial opportunities to people who honour their contracts.

**Watch.** [Pitch video](https://youtu.be/SN7UhTwHH8k) (Korean) · [Demo video, 2 min](https://youtu.be/m6Tzv2OiEIw) · [Live demo](https://guarantee.ai.kr/demo/) · [Public bridge advance demo](https://guarantee.ai.kr/demo/bridge/) (design simulation)

**Why it is needed.** In today's supply chains, each time an advance moves one tier down (buyer → tier-1 → tier-2), the recipient has to buy a new advance-payment refund guarantee. Guarantees pile up on the same money, and the more orders a company wins, the more its outstanding guarantees fill its limit until it cannot get a new one. The root cause is that no one can confirm in advance that an advance is really spent on its contract, so lenders judge the whole company instead of the contract. SEA confirms disbursement contract by contract: once the record shows an advance was spent as agreed, a guarantor can release exposure by the amount properly disbursed and the limit opens up again (each guarantor decides). And even when export proceeds arrive in USDC, they should be received as matching won tokens and flow through Korean manufacturers' payment chain; a SEA fixes one settlement mint at creation and rejects any other.

**Fit with public procurement.** Korea's 2026 advance-payment reform (use plans, dedicated accounts, staged release, usage checks, direct subcontractor shares, clawback) maps onto SEA item by item; the patent was filed before the reform. Put that account-based system on chain and it is the SEA. No rule yet recognises the SEA record as evidence.

**Rights.** The SEA layer in this repository implements **granted Korean Patent No. 10-3048854** (registered 11 November 2026), and an international application under the PCT based on it is pending (PCT/KR2026/019714). The token layer is patent pending and its source is not published. Viewing or running the code does not grant a licence to practise the patent.

**SEA.** SEA (Secure Execution Assurance) is an on-chain vault that controls disbursement with a programmable contract and connects its record to guarantee and credit underwriting. An escrow holds money; SEA governs how it is spent and hands the record to lenders and guarantors. This repository implements it; Guarantee.ai is the team name. "Assurance" means assurance that funds are executed as contracted, not a guarantee: guarantors provide the cover.

**The point.** When contract payments settle in tokens, guarantors and banks can monitor fund flows in real time instead of reviewing paperwork after the fact. Advances are disbursed only for their contracted purpose, any deviation is visible to the buyer and the lenders at once, and as information asymmetry narrows, more guarantee and credit capacity follows.

**What it is.** One SEA per contract on Solana. Payments leave only when all SEA conditions pass; rejections are recorded onchain with a reason code instead of reverting; every payment segment carries a control coefficient, so the remaining risk exposure (total budget − controlled amount) is readable onchain. Guarantors and banks can set limits and premiums from that number. Guarantee.ai is designed to hold no funds (the demo upgrade authority is not yet revoked) and does not sell or broker guarantees; any cover is written by guarantors.

**Evidence.** Two devnet runs: (1) SEA layer alone, 14-step shipbuilding-supplier scenario, 25 transactions, 2026-11-19; (2) SEA layer plus token layer, 15-step scrubber retrofit scenario (KRW 2.0bn), 49 transactions (including two lease-payment receipts of KRW 36m, each distributed pro rata), 38/38 onchain checks, 2026-12-05. Rust unit tests 7/7; instruction encoding in the web demo matches Rust serialization byte-for-byte (7/7).

**Verify in one line.** `node app/test/live.mjs` reads Solana devnet directly (no wallet, no install) and checks that both programs are executable, that all 49 transactions of the 2026-12-05 run ended as recorded (including the two onchain rejections, errors 6015 and 6021), and that the 22 accounts of the 2026-11-19 SEA are byte-identical to the dump in this repository. GitHub Actions repeats it on every push (the `devnet` badge).

**Verify in three minutes.** See the table in [3분에 확인하기](#3분에-확인하기): a passing payment (tx 12), an undocumented request recorded as a successful transaction with reason code 6 and no token movement (tx 16), verifier confirmations as separate transactions (tx 13, 15, 20), an over-issuance rejected onchain with error 6015 (tx 33), and a lease payment received and distributed pro rata (tx 36–38).

**Does lower exposure mean no guarantee risk?** No. Exposure only counts money SEA does not yet control. Non-completion, defects and false confirmation remain, and that residual risk is what a guarantor takes on. SEA changes how large a loss can get and how early a problem is seen.

**Oracle, inspection, supervision.** SEA does not inspect. It checks that a 32-byte evidence reference is attached; progress is confirmed by a verifier other than the contractor (inspector, supervisor, classification society), and the token layer counts only confirmed payments as verified cost. Who confirmed what, and when, stays onchain. The risk that a confirmation is false remains, and that is the guarantor's part.

**Scope of disclosure.** The SEA layer implements Korean Patent No. 10-3048854 and is published here for review. The token layer is patent pending; only its program address, run log and outcomes are published (issuance capped at verified cost; a defect amount is absorbed first by the over-collateral as a first-loss buffer, and only the excess is restricted, released once the repair is confirmed).

**Why Busan.** The suppliers who receive these advances (marine-equipment makers and ship-repair yards), maritime-finance desks, the exchange and securities depository, and Korea's scrubber lease-receivable token pilot are all in one city. SEA targets two open issues from that pilot: warehousing risk and time to issuance. Originator eligibility is a regulatory matter SEA does not solve.

**Limits.** Devnet and test tokens only; a single operator key in the demo; upgrade authority not revoked; no external audit; guarantor-panel figures are illustrative. Personal research, unrelated to the author's employer.

## 권리와 고지

- 이 저장소의 SEA 층은 등록특허 제10-3048854호(프로젝트 자금의 스마트 컨트랙트 기반 집행 관리 시스템)의 실시예입니다. 같은 발명을 기초로 PCT 국제출원(PCT/KR2026/019714)을 했습니다. 코드 열람이나 실행의 허락은 특허 실시의 허락을 포함하지 않습니다(`LICENSE`).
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
