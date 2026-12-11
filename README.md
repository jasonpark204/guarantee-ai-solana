# SEA (Secure Execution Assurance) · 선금 온체인 볼트 (Solana)

Guarantee.ai

[![tests](https://github.com/jasonpark204/guarantee-ai-solana/actions/workflows/ci.yml/badge.svg)](https://github.com/jasonpark204/guarantee-ai-solana/actions/workflows/ci.yml) [![devnet](https://github.com/jasonpark204/guarantee-ai-solana/actions/workflows/devnet.yml/badge.svg)](https://github.com/jasonpark204/guarantee-ai-solana/actions/workflows/devnet.yml)

[웹 데모](https://guarantee.ai.kr/demo/) · [정부 교량 선금 데모](https://guarantee.ai.kr/demo/bridge/) · [홈페이지](https://guarantee.ai.kr) · [English](#for-reviewers-english)

**선금은 오늘 나가는데, 하수급인에게 제대로 갔는지는 길게는 20일 뒤에야 서류로 맞춰 봅니다. SEA는 그 확인을 지급 전으로 옮깁니다.**

승인한 사용계획을 계약별 온체인 볼트의 조건으로 적으면, 선금은 등록한 협력사와 허용된 용도로만 나가고 계획 밖 지급은 나가기 전에 멈춥니다. 지급과 거절은 사유와 함께 체인에 남아 발주기관의 사용내역 확인 자료가 되고, 보증기관과 은행은 같은 기록으로 한도와 요율을 판단합니다. 보증은 보증기관이 합니다.

**SEA(Secure Execution Assurance)** · 프로그래머블 컨트랙트로 대금을 약정 용도대로만 집행하고, 그 기록을 금융기관의 보증·여신 심사에 잇는 온체인 볼트입니다. 이 저장소가 그 구현입니다. Guarantee.ai는 서비스 이름입니다. Assurance는 「보증」이 아니라 「보장」의 뜻입니다. 집행이 약정 용도대로 이뤄지도록 보장하고, 보증은 보증기관이 합니다.

> 개인 연구(박재성)입니다. SEA 층은 등록특허 제10-3048854호의 실시예이며, 재직 회사와 무관합니다.
> 코드 이름 `contract_vault`, 소스 주석(`lib.rs`, `client.ts`)의 「금고」·「볼트」는 모두 SEA를 가리킵니다. 소스는 devnet에 배포한 그대로 두려고 주석을 고치지 않았습니다. 이 저장소의 「위험노출액」은 데모 화면의 「미통제 금액」과 같은 값입니다.

## 한눈에 보기

| | |
|---|---|
| **문제** | 선금은 오늘 나가는데, 하수급인에게 제대로 갔는지는 길게는 20일 뒤에야 서류로 맞춰 봅니다. 그 사이 선금이 계약 밖으로 새면 남은 일은 멈추고, 손실은 보증으로 메웁니다. |
| **SEA가 하는 일** | 승인한 사용계획을 지급 조건으로 바꿉니다. 계약마다 하나의 온체인 볼트(SEA)가 조건에 맞는 지급만 내보내고, 거절과 보류도 사유와 함께 남깁니다. |
| **누가 쓰나** | 발주기관: 사용내역 확인을 지급 뒤에서 지급 전으로 · 수급인과 협력사: 계약대로 쓴 기록이 이행 실적이 됨 · 금융기관: 같은 기록으로 보증·여신 한도와 요율을 판단 |
| **무엇이 새로운가** | 에스크로와 전용계좌도 돈을 묶어 둡니다. SEA가 더하는 것은 셋입니다. ① 지급 전에 조건을 봅니다. ② 지급 기록이 곧 사용내역이 됩니다. ③ 그 기록이 보증·여신 판단의 숫자(위험노출액)가 됩니다. |
| **왜 블록체인인가** | 발주기관, 수급인, 금융기관이 각자 장부를 맞춰 보지 않고 같은 기록을 함께 읽으며, 누구도 몰래 고칠 수 없습니다. 예금토큰이나 원화 스테이블코인으로 지급하면 조건 확인과 지급이 한 번에 끝납니다. |
| **지금 어디까지** | 솔라나 devnet에서 선금 200억원 시나리오를 25건 거래로 실행했고 거절 5건이 기록됐습니다. 공공 교량 선금은 설계 시뮬레이션입니다. 실제 계약과 실제 자금에는 아직 쓰이지 않았습니다. |
| **권리** | 등록특허 제10-3048854호, PCT 국제출원, 특허출원 20건 |
| **Guarantee.ai의 자리** | 돈을 맡거나 보증을 팔지 않습니다. 보증은 보증기관이, 볼트 운영은 인가 금융기관이 합니다. |

## 권리

| 대상 | 권리 상태 | 이 저장소에 공개한 범위 |
|---|---|---|
| **SEA 층** (`programs/contract_vault`) | **등록특허 제10-3048854호** 「프로젝트 자금의 스마트 컨트랙트 기반 집행 관리 시스템」 (대한민국, 2026.11.11 등록) | 소스, 시험, devnet 실행 기록 |
| 해외 | **PCT 국제출원 중** · 등록특허 제10-3048854호를 기초로 한 국제출원 PCT/KR2026/019714 | 국제공개 전 |
| 후속 발명 | 특허출원 중(출원공개 전) | 다루는 문제와 효과만 |

SEA 층은 등록된 권리의 실시예입니다. 코드 열람이나 실행의 허락은 특허 실시의 허락을 포함하지 않습니다([`LICENSE`](LICENSE)). 공공 발주기관에는 무상 실시를 허락하는 방침이고, 시스템을 구축·운영하는 사업자와 금융기관은 협의 대상입니다.

**바로 가기** · [한눈에 보기](#한눈에-보기) · [정부 선금 제도와 맞는 자리](#정부-선금-제도와-맞는-자리) · [3분에 확인하기](#3분에-확인하기) · [데모 두 가지](#데모-두-가지) · [체인이 지키는 것과 믿어야 하는 것](#체인이-지키는-것과-믿어야-하는-것) · [자주 받는 질문](#자주-받는-질문) · [devnet 실행 기록](#devnet-실행-기록) · [한계](#한계-정직하게) · [For reviewers (English)](#for-reviewers-english)

## 정부 선금 제도와 맞는 자리

계좌 기반의 정부 선금 제도를 온체인으로 옮기면 그대로 SEA와 맞습니다. 정부가 예금토큰 등으로 재정 지출을 시작한다면 SEA가 그 집행 수단이 될 수 있습니다.

**정부 방안보다 석 달 먼저.** 2025.11.23 임시출원(우선일, 사용계획을 지급 조건으로) → 2026.2.25 관계부처 합동 「선금 제도 합리화 방안」 → 2026.4 사용계획서·전용계좌(계약예규 개정) → 2026.7.1 단계적 지급(최초 30~50%, 확인 뒤 70%) → 2026.11.11 특허 등록. 정부가 이 출원을 참고했다는 뜻이 아니라, 현장의 같은 문제를 같은 방향으로 먼저 풀었다는 뜻입니다. 우선일은 등록공보에 적힌 날짜입니다.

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

넷째 줄이 아래 선금 실행의 확인입니다. 둘째·셋째 줄은 같은 SEA 층 위에서 돌린 후속 발명(특허출원 중)의 2026-12-05 실행을 확인합니다. 같은 확인을 저장소에 올릴 때마다 GitHub Actions가 다시 돌립니다(위의 `devnet` 배지).

**거래 하나씩 보기.** 설치 없이 Solana Explorer에서 바로 볼 수 있는 2026-11-19 선금 실행(조선·해양기자재 200억원)의 거래입니다. 번호는 [`devnet_run_2026-11-19.txt`](runs/devnet_run_2026-11-19.txt)의 시나리오 번호입니다. 회사 이름은 모두 가상입니다.

| 확인할 것 | 거래 | 볼 곳 |
|---|---|---|
| 조건을 통과한 지급만 나간다 | [1번](https://explorer.solana.com/tx/deUaan1kGnPCvX8Bghnb36oFh8QszWrwVFp6n9NWncJSgHCp4VEVhfnum14yjpmEcuWJMchVtw8cHjmgckzZwHY?cluster=devnet) | 30억원이 SEA에서 협력사 지갑으로 |
| 무증빙 요청은 돈이 나가지 않고 사유만 남는다 | [2번](https://explorer.solana.com/tx/oQKFyQHBHBuwFdJDv43DBMDYNx8HEAFFAP2oUERrSqH1k22Lo6g9SoSZmndSvAxyjsrbb88t789r5mfRFPZLcgJ?cluster=devnet) | 거래는 **성공**, 토큰 이동 없음, 사유 6 |
| 미등록 지갑과 한도 초과는 거절된다 | [3번](https://explorer.solana.com/tx/2owkWNZXB9vPjhNuLhVgoG1Ce2woixGZeVZXaRs8SrVJS4hSeJ7naLbL64EazApDc7FbghiLxnx1w7b18RYNVVGU?cluster=devnet) · [4번](https://explorer.solana.com/tx/3EUoKzEd3Sxbkc7ob12urH1r9XZUDyRKHAUcA4AuJZ4Wue71tspfBbHGc9BYFPFyvQSsxp82WYpbMQ6oGZqA7hLS?cluster=devnet) | 사유 3, 사유 5 |
| 이상 신호와 보류가 체인에 바로 남는다 | [8번](https://explorer.solana.com/tx/5BbLgsRpxKicaAUackh2MM3jcrk1g8YKUk59g1fi5x5qS8W1cjMYXLUuBa4sczJxPHFbgw6mR2Sip2UFFgX5hpsS?cluster=devnet) · [9번](https://explorer.solana.com/tx/4PABAq7wi4LqTbrvFhsc1GPz14rvdDHEHyQSA3kC61oBVVn8YMWZ7Z5M6pidvWkoSWDhwXb1pmT8k1o5Jb8UtPyu?cluster=devnet) · [10번](https://explorer.solana.com/tx/5bnNPtG11Fm8MPiEGnQjwbv6qYz4uLpebqm7Roe6ha4aKJ6NPAojSLPV5wTcxHM1Lz8Vemh6G3BP7v9S8NYjJCK4?cluster=devnet) | 보류 중 요청은 사유 1로 거절 |
| 잠그면 남은 선금은 나가지 않는다 | [13번](https://explorer.solana.com/tx/4shpLBKyKibc3ceEv4XHu5JktwHc8rK8vkShbe3S5zEhPhrGX9Mx8xCFbwKkX9ZHttmdcWyMhuT14GrFaJsDaYHh?cluster=devnet) · [14번](https://explorer.solana.com/tx/29rEve3vrF7QPD24x4YLd8XjoowKBHgQjnA5At8HXj2t9zjPmmL7UxqoAQcH7EdnxfdAudF4eRVBL1ugD2vnqv4q?cluster=devnet) | 잠금 뒤 요청도 사유 1 |

웹에서 보려면 `demo/index.html`을 열어 「Solana devnet · 실제 기록 보기」를 누르거나 https://guarantee.ai.kr/demo/ 를 엽니다.

## 데모 두 가지

| | 시나리오 | 실행 | 여는 곳 |
|---|---|---|---|
| 1 | 조선·해양기자재 협력사 선금 200억원, 14단계 | **Solana devnet 실행**(2026-11-19, 거래 25건) | [`demo/index.html`](demo/index.html) · [guarantee.ai.kr/demo](https://guarantee.ai.kr/demo/) |
| 2 | 정부 교량 건설공사 선금, 사용계획서대로 집행하고 집행된 만큼 선금보증 노출을 덜어냄, 12단계 | 설계 시뮬레이션(브라우저 계산, devnet 미실행) | [`demo/bridge/index.html`](demo/bridge/index.html) · [guarantee.ai.kr/demo/bridge](https://guarantee.ai.kr/demo/bridge/) |

**1. 조선기자재 선금(SEA 층, devnet).** 보류 중에는 조건이 맞는 요청도 나가지 않고, 지급·거절이 사유와 통제계수와 함께 남습니다.

![조선기자재 선금 데모: SEA 상태, 미통제 금액, 지급구간 기록](docs/img/demo-advance-vault.jpg)

**2. 정부 교량 선금(설계 시뮬레이션).** 11단계: 지금 방식은 선금 50억원 전액이 정산 때까지 보증 노출로 남고, SEA 기록 기준으로는 확인된 집행 25억원을 덜어냅니다. 모든 기관과 금액은 가상입니다.

![정부 교량 건설공사 선금 데모 11단계: 보증기관 화면](docs/img/demo-bridge.jpg)

같은 기록은 공사가 끝난 뒤 설비 금융으로도 이어집니다. 이 부분은 특허출원 중이라 다루는 문제와 효과만 소개하며, 2026-12-05 devnet 실행 기록은 [`RUN.md`](runs/scrubber_2026-12-05/RUN.md)에 있습니다.

## 체인이 지키는 것과 믿어야 하는 것

| 체인이 강제하는 것 | 기록으로 지켜보는 것 | 믿어야 하는 것 |
|---|---|---|
| 계약마다 SEA 하나, 예치는 SEA로만 | 이상 징후 신호 | 공정 확인과 증빙을 전하는 오라클 |
| 다섯 조건(활성 상태·기간·등록된 받는 곳·허용 용도·한도)을 모두 통과한 지급만 | 거절·보류 이력 | 고객 확인(KYC)을 한 기관 |
| 보류·잠금 상태에서는 지급 불가 | 상태 변경(활성·보류·잠금) 이력 | 운영 권한을 쥔 기관(데모는 운영자 지갑 하나) |
| 거절도 사유 코드와 함께 기록 | | devnet 원장과 조회 노드 |

체인의 지급 기록이 공정 완료나 은행 지급 자체를 증명하지는 않습니다. 그 확인은 오라클과 담당자가 하고, SEA는 그 결과를 지급 조건으로 씁니다.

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
- **금융기관이 얻는 것**: 같은 기록을 직접 읽습니다. 은행은 대출과 지급보증에, 보증기관은 한도와 요율에, 신탁·증권사는 유동화의 기초 자료로 씁니다.

## 솔라나 활용 내역

| 솔라나 기능 | 여기서 하는 일 | 확인 |
|---|---|---|
| PDA SEA(계약마다 하나) | 시드 "vault" + 발주자 + SEA 번호. 개인 키가 없는 계약별 SEA | `create_vault` |
| PDA SEA 토큰 계정 | SEA가 소유한 토큰 계정. 프로그램 서명으로만 지급 | `request_payment` |
| 지급구간(Segment) 계정 | 지급·거절마다 하나씩 생겨 사유 코드, 통제계수, 통제범위 기여액을 담음 | 11.19 실행 10건(지급 5, 거절 5) |
| 거절을 성공 거래로 기록 | 조건이 어긋나도 거래를 되돌리지 않고 돈만 내보내지 않음. 거절이 감사 기록으로 남음 | 11.19 거절 5건(사유 6·3·5·1·1) |
| 상태머신 | 활성 ↔ 보류, 잠금(되돌릴 수 없음). 보류·잠금의 근거 구간은 통제계수 0 | 11.19 9·11·13단계 |
| SPL 토큰 | SEA를 만들 때 지킬 결제 토큰을 정하고, 다른 토큰은 거절(`WrongMint`) | 테스트 결제 토큰 |
| 계정 직접 판독 | 웹이 IDL 없이 Anchor 판별자 + Borsh로 명령을 만들고 계정을 읽음 | `app/test/xcheck.mjs` 7/7 |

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
1. 역할 분리: SEA는 검사하지 않습니다. SEA가 보는 것은 증빙 참조값(32바이트 해시)이 붙었는지이고, 공정 확인은 수급인이 아닌 확인 주체(검사기관, 감리, 선급)의 서명으로 받습니다.
2. 책임 추적: 누가 언제 지급을 요청하고, 누가 보류·잠금을 걸었는지가 거래로 남아 바꿀 수 없습니다(위 표의 8·9·13번).
3. 잔여 위험은 보증: 그래도 확인이 거짓일 위험은 남고, 그 몫을 보증기관이 인수합니다. 그래서 SEA만으로 끝나지 않고 보증이 붙습니다.


**Guarantee.ai는 보증회사인가요?**
아닙니다. 돈을 맡지 않고, 보증을 팔거나 중개하지 않습니다. 보증할지와 요율은 보증기관이 정합니다.

**후속 발명의 소스는 왜 없나요?**
특허출원 중이고 출원공개 전입니다. 다루는 문제와 효과만 소개합니다. SEA 층은 등록특허의 실시예라 소스까지 공개합니다.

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

- **수출 대금과 공공 조달**: 스테이블코인으로 받은 수출 선수금, 원화 토큰으로 집행되는 정부 발주 선금에 같은 SEA를 씁니다. 국내 규정 정비가 전제입니다.
- **AI 에이전트 경제**: 에이전트가 기업을 대신해 결제할 때 위임 범위(용도·한도·수취처)를 SEA 조건으로 고정하면, 범위 밖 지출은 집행되지 않고 금융기관은 그 거래에 보증과 여신을 붙일 근거를 얻습니다(특허출원 중).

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
| devnet 대조 `live.mjs` | 두 프로그램 실행 가능, 12.05 거래 49/49건 기록과 일치, 11.19 계정 22/22개 원본과 바이트 일치(2026-12-09) |

## 한계 (정직하게)

- devnet과 테스트 토큰으로만 돌렸습니다. 실제 지급 서비스가 아닙니다.
- 원화 결제 수단은 아직 체인 위에 없습니다. 원화 스테이블코인 법안은 국회에 있고, 예금토큰은 정부 국고 집행 실증 단계입니다. SEA는 만들 때 지킬 토큰을 정하므로, 원화 토큰이 열리면 그 토큰을 넣습니다.
- 운영자 키 하나가 KYC 승인, 이상신호, 상태 변경을 맡습니다. 데모에서는 지갑 하나가 발주자·수급자·운영자 세 역할을 합니다. 실제 운용에서는 각자 서명하고, 운영자 권한은 인가 기관과 다중 서명으로 나눠야 합니다.
- 프로그램의 업그레이드 권한을 없애지 않았습니다(devnet 시연용).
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

devnet이 새 배포에 sBPF v3 형식을 요구하면, Anchor CLI로 v3 빌드한 파일을 Playground의 Program binary로 가져와 배포합니다.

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

**The point.** An advance leaves today, but whether it reached the subcontractors is reconciled on paper up to 20 days later. SEA moves that check to before payment. Write the approved usage plan as the conditions of a per-contract on-chain vault, and the advance goes only to registered suppliers for allowed purposes; off-plan payments stop before they leave. Payments and refusals stay on chain with a reason, so the procuring agency can check use from the record, and guarantors and banks set limits and pricing from the same record. Guarantors provide any cover.

**Try it.** [Live demo](https://guarantee.ai.kr/demo/) (devnet record, Korean interface) · [Public bridge advance demo](https://guarantee.ai.kr/demo/bridge/) (design simulation, Korean)

**Fit with Korea's advance-payment rules.** Korea's 2026 reform (usage plans, dedicated accounts, staged release, usage checks, direct subcontractor shares, clawback) maps onto SEA item by item. The patent's priority date (23 November 2025) is three months before the government plan (25 February 2026); this does not mean the government drew on the filing, only that the same field problem was solved in the same direction, earlier. No rule yet recognises the SEA record as evidence.

**Rights.** The SEA layer in this repository implements **granted Korean Patent No. 10-3048854** (registered 11 November 2026), and an international application under the PCT based on it is pending (PCT/KR2026/019714). Follow-on inventions are patent pending; for them we describe only the problem and the effect. Viewing or running the code does not grant a licence to practise the patent.

**SEA.** SEA (Secure Execution Assurance) is an on-chain vault that controls disbursement with a programmable contract and connects its record to guarantee and credit underwriting. An escrow holds money; SEA governs how it is spent and hands the record to lenders and guarantors. Guarantee.ai is the service name. "Assurance" means assurance that funds are executed as contracted, not a guarantee.

**What it is.** One SEA per contract on Solana. Payments leave only when all SEA conditions pass; rejections are recorded onchain with a reason code instead of reverting; every payment segment carries a control coefficient, so the remaining risk exposure (total budget − controlled amount) is readable onchain. Guarantee.ai is designed to hold no funds (the demo upgrade authority is not yet revoked) and does not sell or broker guarantees.

**Evidence.** Devnet run of 19 November 2026: SEA layer, 14-step shipbuilding-supplier advance scenario (KRW 20bn), 25 transactions, 5 recorded refusals, vault locked at the end. A follow-on, patent-pending scenario run on the same SEA layer on 5 December 2026 is also recorded (49 transactions). Rust unit tests 7/7; instruction encoding in the web demo matches Rust serialization byte-for-byte (7/7).

**Verify in one line.** `node app/test/live.mjs` reads Solana devnet directly (no wallet, no install) and checks that the 22 accounts of the 2026-11-19 SEA are byte-identical to the dump in this repository, along with the 2026-12-05 run. GitHub Actions repeats it on every push (the `devnet` badge).

**Verify in three minutes.** See the table in [3분에 확인하기](#3분에-확인하기): a passing payment (1), an undocumented request recorded as a successful transaction with reason code 6 and no token movement (2), an unregistered wallet and an over-limit request refused (3, 4), an anomaly flag, a hold and a refusal during the hold (8–10), and a lock after which nothing leaves (13, 14).

**What the chain enforces, and what must be trusted.** Enforced: one SEA per contract; only payments passing all five conditions (active state, period, registered payee, allowed purpose, limit); no payment on hold or lock; refusals recorded with a reason. Recorded and watched: anomaly flags, refusal and hold history, state changes. Trusted: the oracle relaying work confirmations and evidence, the institution that performed KYC, the institution holding operating authority (one operator wallet in the demo), and the devnet ledger and RPC nodes. An on-chain payment record does not by itself prove that work was completed or a bank payment made.

**Does lower exposure mean no guarantee risk?** No. Exposure only counts money SEA does not yet control. Non-completion, defects and false confirmation remain, and that residual risk is what a guarantor takes on. SEA changes how large a loss can get and how early a problem is seen.

**Limits.** Devnet and test tokens only; a single operator key in the demo; upgrade authority not revoked; no external audit; guarantor-panel figures are illustrative. Personal research, unrelated to the author's employer.

## 권리와 고지

- 이 저장소의 SEA 층은 등록특허 제10-3048854호(프로젝트 자금의 스마트 컨트랙트 기반 집행 관리 시스템)의 실시예입니다. 같은 발명을 기초로 PCT 국제출원(PCT/KR2026/019714)을 했습니다. 코드 열람이나 실행의 허락은 특허 실시의 허락을 포함하지 않습니다(`LICENSE`).
- 회사명, 선박, 기관은 모두 가상입니다. devnet 테스트 토큰은 가치가 없습니다.
- 「특허출원 중」으로 표시한 부분은 다루는 문제와 효과만 보여 주며, 작동 방식은 공개하지 않습니다.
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
