// 부산·경남 조선·해양기자재 협력사 시나리오(회사명은 모두 가상)
export const MAX_CATEGORIES = 6;
export const EOK = 100_000_000; // 1억원. 테스트 토큰 1개 = 1원
export const BPS = 10_000;
export const PARTIAL_BPS = 5_000;

export const SCENARIO = {
  contractText:
    '선박건조계약서(가상) | 발주자: 선주(가상) | 수급자: 한바다중공업(가상) | 선박: 5만톤급 석유화학제품운반선 1척 | ' +
    '선금 200억원 | 사용 계획: 후판 60억원, 기자재 80억원, 노무비 40억원 | 집행기간: 계약일부터 180일',
  total: 200 * EOK,
  categories: [
    { name: '후판', limit: 60 * EOK, evidence: true, evidenceName: '납품 확인서' },
    { name: '기자재', limit: 80 * EOK, evidence: true, evidenceName: '검수 확인서' },
    { name: '노무비', limit: 40 * EOK, evidence: false, evidenceName: '' },
  ],
  periodDays: 180,
  payees: [
    { key: 'steel', label: '수영강판(가상)', role: '후판 공급', kyc: true },
    { key: 'engine', label: '해솔엔진(가상)', role: '엔진 부품', kyc: true },
    { key: 'outfit', label: '미음기자재(가상)', role: '의장품', kyc: true },
    { key: 'labor', label: '다대인력(가상)', role: '협력 인력', kyc: true },
    { key: 'pending', label: '명지상사(가상)', role: 'KYC 진행 전', kyc: false },
  ],
};

// 따라가기 시나리오. request의 evidence: 'doc'이면 확인서 해시를 붙인다.
export const SCRIPT = [
  { type: 'request', payee: 'steel', category: 0, amount: 30 * EOK, evidence: 'doc',
    title: '수영강판 · 후판 30억원 · 납품 확인서 첨부' },
  { type: 'request', payee: 'engine', category: 1, amount: 25 * EOK, evidence: 'none',
    title: '해솔엔진 · 기자재 25억원 · 증빙 없음' },
  { type: 'request', payee: 'pending', category: 1, amount: 10 * EOK, evidence: 'doc',
    title: '명지상사 · 기자재 10억원 · KYC 전 업체' },
  { type: 'request', payee: 'labor', category: 2, amount: 45 * EOK, evidence: 'none',
    title: '다대인력 · 노무비 45억원 · 한도 40억원' },
  { type: 'request', payee: 'engine', category: 1, amount: 25 * EOK, evidence: 'doc',
    title: '해솔엔진 · 기자재 25억원 · 검수 확인서 첨부' },
  { type: 'request', payee: 'outfit', category: 1, amount: 20 * EOK, evidence: 'doc',
    title: '미음기자재 · 기자재 20억원 · 검수 확인서 첨부' },
  { type: 'request', payee: 'labor', category: 2, amount: 15 * EOK, evidence: 'none',
    title: '다대인력 · 노무비 15억원' },
  { type: 'anomaly', target: 'outfit',
    title: '운영자 · 미음기자재 지급에 이상신호 표시' },
  { type: 'state', state: 'hold', target: 'outfit',
    title: '운영자 · 같은 구간을 사유로 SEA 보류' },
  { type: 'request', payee: 'labor', category: 2, amount: 5 * EOK, evidence: 'none',
    title: '보류 중 · 다대인력 노무비 5억원' },
  { type: 'state', state: 'active',
    title: '운영자 · 소명 확인 뒤 활성 복귀' },
  { type: 'request', payee: 'steel', category: 0, amount: 10 * EOK, evidence: 'doc',
    title: '수영강판 · 후판 10억원 · 납품 확인서 첨부' },
  { type: 'state', state: 'locked',
    title: '운영자 · 계약 해지로 SEA 잠금' },
  { type: 'request', payee: 'steel', category: 0, amount: 5 * EOK, evidence: 'doc',
    title: '잠금 뒤 · 수영강판 후판 5억원' },
];

export const REASONS = {
  0: 'SEA 조건을 모두 만족해 지급했습니다',
  1: 'SEA가 활성상태가 아닙니다',
  2: '집행기간 밖입니다',
  3: '화이트리스트에 없는 받는 곳입니다(KYC 전)',
  4: '허용되지 않은 카테고리입니다',
  5: '카테고리 한도를 넘습니다',
  6: '오프체인 증빙 참조값이 없습니다',
  7: 'SEA 잔액이 부족합니다',
};

export function evidenceText(step, payeeLabel) {
  const cat = SCENARIO.categories[step.category];
  return `${cat.evidenceName || '증빙'}(가상) | ${payeeLabel} | ${cat.name} | ${step.amount}원 | ${new Date().toISOString()}`;
}
