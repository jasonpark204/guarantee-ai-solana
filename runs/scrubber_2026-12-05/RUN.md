# 스크러버 개조 20억원 · devnet 15단계 실행 기록 (2026-12-05)

선박 스크러버 개조 시나리오다. 회사·선박·기관은 모두 가상이고, 테스트 토큰만 썼다(1단위 = 1원으로 읽는다).

| 항목 | 값 |
|:--|:--|
| 실행 시각 | 2026-12-05 17:13:14 ~ 17:15:21 (한국 시각, 첫·마지막 거래 블록 시각) |
| SEA 층 프로그램 | [`3Xt2VczMskvymWUzv8qMGfoQ1mERn6PFNN1FAutFA4Ug`](https://explorer.solana.com/address/3Xt2VczMskvymWUzv8qMGfoQ1mERn6PFNN1FAutFA4Ug?cluster=devnet) (2026-11-19 배포분 그대로) |
| 토큰 층 프로그램 | [`2TPWvTAZb56eRjvTUJfkakqa7NMABpUMsactGQmpYpKW`](https://explorer.solana.com/address/2TPWvTAZb56eRjvTUJfkakqa7NMABpUMsactGQmpYpKW?cluster=devnet) (특허출원 중, 소스 비공개) |
| SEA | [`EpUPxT7pFVXdC85XfgZzdPqXUxAp8bbZ2SdqgZxNV46H`](https://explorer.solana.com/address/EpUPxT7pFVXdC85XfgZzdPqXUxAp8bbZ2SdqgZxNV46H?cluster=devnet) |
| 결제 토큰(테스트) | `4Kq4viVrv1nEBhvgRXhKGCvY5pDi9sAzGMU5e2V8rb2U` |
| 결과 | 거래 49건. SEA 집행 20억원, 발행 대금 18억원이 리스사로 회수, SEA 잔액 1.5억원(반환분). 실행 스크립트가 단계마다 체인 계정을 다시 읽어 검산 38/38 일치 |

「거절(사유 n)」은 SEA가 돈을 내보내지 않고 사유를 기록한 **성공** 거래이고, 「체인 거절」은 프로그램이 오류로 실패시킨 거래다. 두 체인 거절(33·42번)은 실패 거래를 다시 조회해 오류 코드를 확인했다.


**0단계. 준비 — 테스트 결제 토큰과 계정**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 1 | 결제 토큰 만들기 | 테스트 결제 토큰 생성(1단위 = 1원) | [4UQTpK6N…](https://explorer.solana.com/tx/4UQTpK6Nxy7SUMPXX5KtBmmSh8tXXjwrsj7ductcPLbKqfEF19fXLJG4iD4yBshkQ9bccBtKRFCVEEk137hfZnkH?cluster=devnet) |
| 2 | 계정 임대료용 SOL 나눠 주기 | SOL 전송 | [sDVmCGFb…](https://explorer.solana.com/tx/sDVmCGFbpap3QSDHxyvvxxXzpFdetk4BYkS9MYFK3z91sKTMaT48KQVbdWYRiRrnPRc5JBs9mrtKDSDWVUGd1YK?cluster=devnet) |
| 3 | 토큰 계정 1/3 | 토큰 계정 생성 | [343RgVZ1…](https://explorer.solana.com/tx/343RgVZ11ahXHGpYBwKKDkYP2WRVA7x6qdniipmqVwur5bbdCq8pyK48zXyFBqM7Nps2LcfUd6opwiwrZ5yMV92G?cluster=devnet) |
| 4 | 토큰 계정 2/3 | 토큰 계정 생성 | [3FfmFMeJ…](https://explorer.solana.com/tx/3FfmFMeJQ979gQGWsxYtHiFB87QAVE2RJSq2K9pU9gxM6uwBfKNbmHZX8c5jaQFjjGL81Vu4Gabn7y6sQCLfFeU3?cluster=devnet) |
| 5 | 토큰 계정 3/3 | 토큰 계정 생성 | [4Z6V4UJF…](https://explorer.solana.com/tx/4Z6V4UJFozwjq3kvZJkuvkVYhvggXHbyheNT6e7r2HNY8eLM4ohbRJHxKmTjK8tDCspxR5Nk7G6M8WNtt8vpd3kK?cluster=devnet) |
| 6 | 시연용 토큰 지급(리스사 20억원, 투자자1 12억원, 기관 X 6억원, 선주 A 7,200만원) | 시연 잔액 지급 | [DDyh7u6B…](https://explorer.solana.com/tx/DDyh7u6BVuDnLPoYZ3yMeHcFvToHAveD6GXqtiY7bf3dK6qiFHgepAJHHph67JdTCkR6TCEsNyZCttVLGCWmhCR?cluster=devnet) |

**1단계. 리스사 C가 SEA 개설(5개 공정, 20억원)·예치, 제작사 M·설치팀 B 등록과 KYC, 토큰 층 개설**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 7 | SEA 개설 | SEA 생성 · 5개 공정, 총 20억원 | [4pdRazmQ…](https://explorer.solana.com/tx/4pdRazmQsoXeCi7pumRP73tB5a3aNsy1uHDdEd72DdbDZzUwUWGvLCnKd7hVUD2bWqxeMqdNB38ZnXgGrt8vFPbP?cluster=devnet) |
| 8 | 선행 자금 20억원 예치 | SEA 잔액 20억원 | [5pwnk4vg…](https://explorer.solana.com/tx/5pwnk4vgsMy6AkHiFFBjg969hVz4BZuqMNi2gJFVgJ24Ax7UxVePDg1mUMH5AB5fhG9qguhs4NKU8j4VGFSLn2Xz?cluster=devnet) |
| 9 | 제작사 M 등록·KYC | 화이트리스트 등록 | [4YHvLBLi…](https://explorer.solana.com/tx/4YHvLBLiTbgDJYhz7ZU9HACdBPsdxVJGsr8Fr6vgQ7VgSzYuY7yYe1DanSwDU1wb4LXskSPVEgtvC9Qswtx4dS7q?cluster=devnet) |
| 10 | 설치팀 B 등록·KYC | 화이트리스트 등록 | [3MsL9t2U…](https://explorer.solana.com/tx/3MsL9t2U1vMJo1LwrZ2x9roapXoc6beMXNnS7rQySQ6AUCzAd5WwvpYfGJC9egghH4hnHzLa6WGoVQXrfDetuxkR?cluster=devnet) |
| 11 | 토큰 층 개설(단위가액 1만원, 발행인 D, 회수 계정 = 리스사) | 토큰 층 생성 | [3qhPWQpT…](https://explorer.solana.com/tx/3qhPWQpToVLFQsZocrZJxzEQ4UEfAHGbMkUMaKH2Z4keKK2AiLZXAEGQGNWQRdJSxnVQyXdKFvpXJ8k1QcXaDLBa?cluster=devnet) |

**2단계. 설계 2억원 지급 → 검사기관 K 확인**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 12 | 지급 요청 설계 2억원 | 지급 #0 · SEA 잔액 18억원 | [524rRSu9…](https://explorer.solana.com/tx/524rRSu9bASu3GvxVCg9ceEtqBgceKcixzoVXyd7TVAMpSFZtWve5bbQ9E9WHZ7s7kR3dRevdZw872LcJZE3kZzh?cluster=devnet) |
| 13 | 검사기관 K 확인(설계) | 확인 기록 · 검증 원가 누계 2억원 | [5ZPPRacZ…](https://explorer.solana.com/tx/5ZPPRacZpNLQzP4oSAYo6X5zyqtWooaVrRtV2LP6LmgsEeBQsxBofRdLR6kENgoAV23rmEwDh7fthvoJ7qPUN8ZM?cluster=devnet) |

**3단계. 제작 1차 4억원 지급·확인, 제작 2차를 증빙 없이 요청 → 거절(사유 6)**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 14 | 지급 요청 제작 1차 4억원 | 지급 #1 · SEA 잔액 14억원 | [2YGigMjb…](https://explorer.solana.com/tx/2YGigMjb6FdB43r1eAsWv2vZkE3jw1xok1uMPKzuQ8SPPSUYYY5bFNLZ1Yfj63FzyCct5dwM2M5iBJNsi4dUixih?cluster=devnet) |
| 15 | 감리인 S 확인(제작 1차) | 확인 기록 · 검증 원가 누계 6억원 | [4ssr6mv7…](https://explorer.solana.com/tx/4ssr6mv78xRUXP6isiPxA23JXUVzzi4UHrZX3tuMS3Xq98erAoeXCDX9mUFgHygXZdGWqVrQcGig7MiwigZjeBNp?cluster=devnet) |
| 16 | 지급 요청 제작 2차(증빙 없음) 4억원 | 거절(사유 6) #2 · 토큰 이동 없음 | [4n72dKPL…](https://explorer.solana.com/tx/4n72dKPLoaC7i1G8S5se8i9tKKKwRN11213WB3ubZxz3tFD2eG32AAk326LieJarGS4R7TEXND5tVnzN42YSVb1j?cluster=devnet) |

**4단계. 제작 2차 4억원(증빙) 지급·확인, 운송 2억원 지급 → 선주 A 확인**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 17 | 지급 요청 제작 2차 4억원 | 지급 #3 · SEA 잔액 10억원 | [5ENpJAyg…](https://explorer.solana.com/tx/5ENpJAygaVuprF9zTw4EeEEJyDz8xkxNFu3aePv4p3dezF5mcTH4DLfZuEve7Y3VDnmo7wAijRYBGqdEYv1j2Z5Y?cluster=devnet) |
| 18 | 감리인 S 확인(제작 2차) | 확인 기록 · 검증 원가 누계 10억원 | [2KuN1U1a…](https://explorer.solana.com/tx/2KuN1U1asisp4TZQaHw1bmNXS4K7QVdb6zuNSwJJUNNYDmtqrc7NA7gdPMxn5koErr1NpWKXv1psRtv9LSS8HWCg?cluster=devnet) |
| 19 | 지급 요청 운송 2억원 | 지급 #4 · SEA 잔액 8억원 | [383PLRCp…](https://explorer.solana.com/tx/383PLRCpBVSndceS24A5psjLpV3dSoAAJFv9Eb3SNNetTzyfnfjh5Q8JWZcpay5Vq5JJG3V46f8G1W5Fc8AdiwNX?cluster=devnet) |
| 20 | 선주 A 확인(운송) | 확인 기록 · 검증 원가 누계 12억원 | [rVTscEon…](https://explorer.solana.com/tx/rVTscEonF8PyD5rBL9HZcJJKiKNC6QffbeBFPXeY4at2SRwRd7RJQAEMFPEWMeEPRLwHtPSWotFjHjRZtvgxg3h?cluster=devnet) |

**5단계. 설치 1차 3억원 지급 → 이상 신호(통제계수 0.5) → 보류 → 설치 2차 요청 거절(사유 1)**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 21 | 지급 요청 설치 1차 3억원 | 지급 #5 · SEA 잔액 5억원 | [tM3aG6zM…](https://explorer.solana.com/tx/tM3aG6zMmmiuhpYgDgZ9XLyVSmqZHbEe3phg8vt4R24X6Up1TKX4idijrv9sj8FmTQMfW9xdgxvRPqx9ZiZGPTH?cluster=devnet) |
| 22 | 이상 신호(설치 1차) | 지급 #5에 이상 신호 표시 | [ntV2hS7p…](https://explorer.solana.com/tx/ntV2hS7pZHNpf4KtjCK4zctswbch9PWRUxTWBFsixQ9G8tq8SZ15jhniW6RTjTWbKDwuqadgPj1W2AGHWyjEeNr?cluster=devnet) |
| 23 | SEA 보류(근거: 설치 1차) | SEA 상태: 보류 | [2zrEEtE6…](https://explorer.solana.com/tx/2zrEEtE6YvJVvm6Kkh77UjVWRCjzCPDziGVxPvuGLN7cdDUpjX8n2sGPR86gzj3At1NDmkRXaC1TrhYrxNZEoRkb?cluster=devnet) |
| 24 | 지급 요청 설치 2차(보류 중) 3억원 | 거절(사유 1) #6 · 토큰 이동 없음 | [39FDV9cJ…](https://explorer.solana.com/tx/39FDV9cJfGueabPyTA8aqrYtWFPVx3MyxtX53m5KbDVFcBdA97VXRQXCjNhGXXM5o94tYEqnu1rgjZ95KacxXo2G?cluster=devnet) |

**6단계. 활성 복귀, 설치 2차 3억원·시운전 2억원 지급과 확인 → 완공**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 25 | SEA 활성 복귀 | SEA 상태: 활성 | [5K9USpwE…](https://explorer.solana.com/tx/5K9USpwERnJtiZ7VdjEFThkh52ryQFKcCDJWwWqasknwEStc2WFhPZw8PmXPAvunjor4E9VZXevHjkuhCJb5nr99?cluster=devnet) |
| 26 | 감리인 S 확인(설치 1차) | 확인 기록 · 검증 원가 누계 15억원 | [3w7bdYQ6…](https://explorer.solana.com/tx/3w7bdYQ6Nt6UEXkUA16LcS5dvHUYxy2B2PQM3QBH49D7Q8HxYbdenpeQGYq7hEwVYbnuD8QKCPbhmuAuNKzt5Yvs?cluster=devnet) |
| 27 | 지급 요청 설치 2차 3억원 | 지급 #7 · SEA 잔액 2억원 | [4T9LcuGR…](https://explorer.solana.com/tx/4T9LcuGR7hZd7qCKFKJGmGmREzTeLzHU1WhZChQEw9yG1k9DZ74GoNd67sT7dMryv3cwcVn2Pw5gXe2Y53qSXK8i?cluster=devnet) |
| 28 | 감리인 S 확인(설치 2차) | 확인 기록 · 검증 원가 누계 18억원 | [3hN3EVgW…](https://explorer.solana.com/tx/3hN3EVgWnP5XPDDa2WPEZtFXjV4WwxBa2xnMyj4PskY2AJCCBaS39cSHdJse8Rt9joNahRMEGLdvShBoA1izpYjU?cluster=devnet) |
| 29 | 지급 요청 시운전 2억원 | 지급 #8 · SEA 잔액 0원 | [2m5bFEq3…](https://explorer.solana.com/tx/2m5bFEq3CLZssai8CmAXxknatBumyLJEcms6wTMmBeDqSqx7kVPpfLuHJ2HMi69p25ogoMxQibTEmpV92FYCxzwa?cluster=devnet) |
| 30 | 검사기관 K 확인(시운전) | 확인 기록 · 검증 원가 누계 20억원 | [53MhEsvb…](https://explorer.solana.com/tx/53MhEsvbHJpanw9zNuh3uP9THGQJaVSSwMeuaJq4XwPFUiCkUQgFZFkJMLsXHAic62s2X2U1RK4yHLBuoCkQYaRB?cluster=devnet) |

**7단계. 완공일: 발행 단위 A 120,000개(12억원) 발행, 투자자1 매수**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 31 | 발행 단위 A 발행 | A 120,000개(발행액 12억원) → 투자자1 · 발행 대금 12억원 리스사 회수 | [5YZ9vzDm…](https://explorer.solana.com/tx/5YZ9vzDmT3dqKDoexw3hSDdFtVb3zswRKdHwznsry9s6mGexg56VJF397wbxuDa4t9Pb39VmFgHyHKDXqj6ojPkf?cluster=devnet) |

**8단계. 발행 단위 B 60,000개(6억원) 발행, 기관 X 매수 → 확인된 원가를 넘는 추가 발행은 체인 거절**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 32 | 발행 단위 B 발행 | B 60,000개(발행액 6억원) → 기관 X · 발행 대금 누계 18억원 리스사 회수 | [553Me9DD…](https://explorer.solana.com/tx/553Me9DDdcYG9wfweuapSi3jz1BcFpNCTx1RQjDCXTNfs5daKCFKWt4NogpLonVvvVxj5yMhEktodg8GmHpPuHq?cluster=devnet) |
| 33 | 확인된 원가를 넘는 추가 발행 시도(설치 3억원) | 체인 거절(오류 6015) · 발행 없음 | [3SNwsHaH…](https://explorer.solana.com/tx/3SNwsHaHC4G1WvHhLibwcHQvuFb3ettCuX9ChFQFCMf8HkHuUEFpGMFsvY53nd6M47MLdfsvq8BFiYqTPiQUNG2M?cluster=devnet) |

**9단계. 2차 유통: A 50,000개, B 12,000개 이전**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 34 | A 50,000개 이전 | 투자자1 → 투자자2 | [4m1r2RFL…](https://explorer.solana.com/tx/4m1r2RFLidN7DqjWvobiiGSsCGH3iedgsvNiB8e6DPiTf1K2vBQfAmKhBZNyshsakdbF5Cpbk9LEs2SdMqi4Zng9?cluster=devnet) |
| 35 | B 12,000개 이전 | 기관 X → 기관 Y | [3Pzd9yzi…](https://explorer.solana.com/tx/3Pzd9yzi94cg6kQYvvsDY5oqx7B2z74Na7MKwu4h7eVETAT7Yvs8ECvgsL2JYZzfUEtWu4ZxAT9494Zhd1V6AVkY?cluster=devnet) |

**10단계. 선주 A 리스료 3,600만원 입금과 분배**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 36 | 리스료 3,600만원 입금 | 선주 A → 상환재원 SEA 3,600만원 | [2889scMw…](https://explorer.solana.com/tx/2889scMwLvuSG7XHhPeSmjzvSh4KYtHGqSB1AD4ErzbpYJGKG5LfEfU6Rqr6jCuxtTQEqC1EknCMyTDz1PjkVNFJ?cluster=devnet) |
| 37 | A 분배 2,400만원 | 투자자1 1,400만원 · 투자자2 1,000만원 | [5gwT6xTv…](https://explorer.solana.com/tx/5gwT6xTvugV97sVfB39aBJS1SD92vMVKet2p7KLxsurhDQxLH1epdNNP7yHmwgJWLiVbfedGbyJX5e6wbthxJwCX?cluster=devnet) |
| 38 | B 분배 1,200만원 | 기관 X 960만원 · 기관 Y 240만원 | [2XPQeBUw…](https://explorer.solana.com/tx/2XPQeBUwjYJwnGBbREuPWZXJh63R8MpdnBUL8DVXgN9UQnt7FFoh9TMo6U2Vi6mYSE3oVqq1HPsaNPEJ1PexxqWD?cluster=devnet) |

**11단계. 하자: 설치 1차 대금 1.5억원 반환 → 완충이 먼저 흡수**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 39 | 설치 1차 대금 1.5억원 반환 | SEA 잔액 1.5억원 · 하자 1.5억원은 초과담보가 흡수, 이전 제한 없음 | [48iNG3iN…](https://explorer.solana.com/tx/48iNG3iNFDqA6TftZJpt8UNMwhYodE4fE691UoYUt5cKTiPy9GETSjBoM4d5EYzgWHdYjrwevdph9LA5Fr4Jbp9W?cluster=devnet) |

**12단계. 설치 2차 확인 철회 → 그 공정에 묶인 B 몫만 이전 제한**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 40 | 설치 2차 확인 철회 | 하자 3억원 반영 · 남은 초과담보 0.5억원을 넘는 2.5억원 → B 25,000개 이전 제한 | [64qjjfJR…](https://explorer.solana.com/tx/64qjjfJRVPaoGoLADP9Dg3hFSZ6xp54Hb8G5a1dnDtsnSw7yfr5oHgLWZVNDoJ6xxqEfXLvUUySeJw6e9poE2Dyx?cluster=devnet) |

**13단계. B 30,000개 이전 시도 → 체인 거절, 20,000개 이전**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 41 | 투자자2의 B 보유 계정 열기 | 보유 계정 생성 | [5PE6jii2…](https://explorer.solana.com/tx/5PE6jii2wCAXSPZe79Ubrvxvu8EEh2NX9DQCq5caJKPrfu8hDGC7UnJNjWDWHS8McmYuX1iPuvwUrKg1Xk8NsVNT?cluster=devnet) |
| 42 | B 30,000개 이전 시도 | 체인 거절(오류 6021) · 이전 없음 | [3Y8upNDC…](https://explorer.solana.com/tx/3Y8upNDCLEu8u9Adhd2QkGr4uz7dRDrfm47ejtcr6HKvK8WhZp6LZchpZK4Q7KTXHwQz1v1BJDafyY7NByhgqAg2?cluster=devnet) |
| 43 | B 20,000개 이전 | 기관 X → 투자자2 · 제한되지 않은 몫 안에서 이전 | [5wcmobVy…](https://explorer.solana.com/tx/5wcmobVy9yaKAZWctA4kA82JV4PQoNq5RFXcRAq2mCvWv5XtWpThowmHpaEQnpuUgdpijg3ebiwDUCjLq7Bgmcgp?cluster=devnet) |

**14단계. 리스료 3,600만원 분배 → 멈춘 몫 500만원은 미뤄 둠**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 44 | 리스료 3,600만원 입금 | 선주 A → 상환재원 SEA 3,600만원 | [49UUc7WN…](https://explorer.solana.com/tx/49UUc7WNHwtshmKGYzUj6zizHnTJnFVrn1Qq1xR7r6hTeyGuJ8T432oSic9pNhUwfHZhczK1uq7ydbCiPfxwrGv5?cluster=devnet) |
| 45 | A 분배 2,400만원 | 투자자1 1,400만원 · 투자자2 1,000만원 | [saoahUxL…](https://explorer.solana.com/tx/saoahUxLiZzRTzxcUoRn5WmS4Hnhj9WscYPirCXiU8EknezEet1x6zCK4RtKogxzUCZSX8pAGww8xeUEY5ggXGZ?cluster=devnet) |
| 46 | B 분배 1,200만원 | B 1,200만원 중 700만원 지급 · 제한된 몫 500만원 이연 | [3aYpdkrR…](https://explorer.solana.com/tx/3aYpdkrRgdrABHKphiPdt82kCgu8biUonA4ZN5t7HbuJHdE7qCL321GcmVJ99BN1ybHCjcnncZLKGNFqUVRtB6EY?cluster=devnet) |

**15단계. 재시공·재확인 → 이전 제한 해제, 미뤄 둔 500만원 지급**

| 번호 | 내용 | 결과 | 거래 |
|--:|:--|:--|:--|
| 47 | 감리인 S 재확인(설치 2차) | 확인 기록 | [52Jp5yVw…](https://explorer.solana.com/tx/52Jp5yVwAZYJqL5CWHwXHNTousJSNuT4h8j3oRZQJcerhZbR6EszDyDP8XWYvEsyiLanHgHgpn8Kq4udQ2p26cmp?cluster=devnet) |
| 48 | 재확인 반영(B 이전 제한 해제) | B 이전 제한 해제 | [5VBkXgqP…](https://explorer.solana.com/tx/5VBkXgqP2yypRHjrMeC8uZtZdGexTUikUKHdVp8fojtkTeYJPm6AwnQLWDb3YuDWkS5GAhxCm5pXrDCtu9XrFKa7?cluster=devnet) |
| 49 | 미뤄 둔 분배금 지급 | 이연분 500만원 지급 | [MhcvXDWv…](https://explorer.solana.com/tx/MhcvXDWvUyryyj8xBtQg2RAtmQi56n1UtNDpNmscDGc5KAdfzzdEmfZBxB2cAFXnynqpmuASfKsjSTcpuE85RNv?cluster=devnet) |

원자료: `txlog.json`(번호·단계·내용·서명), `result.json`(주소와 끝난 뒤 금액).
