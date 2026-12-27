export type DatasetStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED';
export type DatasetColumn = { name: string; dataType: string; description: string; unit: string; required: boolean };
export type DatasetReview = { id: number; actorId: number; action: string; reason: string; createdAt: string };
export type DatasetInput = {
  title: string; description: string; provider: string; sourceUrl: string; category: string;
  updateFrequency: string; referenceDate: string | null; terms: string; tags: string[];
  columns: DatasetColumn[]; publish: boolean; version: number | null;
};
export type Dataset = Omit<DatasetInput, 'publish' | 'version'> & {
  id: number; ownerId: number; status: DatasetStatus; version: number;
  createdAt: string; updatedAt: string; reviews: DatasetReview[];
};
export type DatasetPage = { content: Dataset[]; page: number; size: number; totalElements: number; totalPages: number };
export type DatasetApi = <T>(path: string, init?: RequestInit) => Promise<T>;
export const statusLabels: Record<DatasetStatus, string> = { DRAFT: '비공개', PENDING: '승인 대기', APPROVED: '공개', REJECTED: '반려' };
export const actionLabels: Record<string, string> = {
  SUBMITTED: '등록 신청', RESUBMITTED: '수정·재신청', PUBLISHED: '관리자 공개', DRAFTED: '관리자 비공개 등록',
  UPDATED: '관리자 수정', APPROVED: '승인', REJECTED: '반려', WITHDRAWN: '공개 중단·신청 취소',
};
export const fieldClass = 'w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink focus:outline-2 focus:outline-offset-2 focus:outline-portal-green disabled:opacity-50';
export const buttonClass = 'cursor-pointer rounded-lg border border-line bg-white px-4 py-2.5 text-sm text-ink hover:bg-paper disabled:cursor-not-allowed disabled:opacity-45';
export const primaryClass = 'cursor-pointer rounded-lg bg-portal-green px-4 py-2.5 text-sm font-semibold text-white hover:bg-portal-green-hover disabled:cursor-not-allowed disabled:opacity-45';
export const emptyInput = (): DatasetInput => ({
  title: '', description: '', provider: '', sourceUrl: '', category: '', updateFrequency: '', referenceDate: null,
  terms: '', tags: [], columns: [{ name: '', dataType: 'STRING', description: '', unit: '', required: false }], publish: false, version: null,
});
export const rateExample = (): DatasetInput => ({
  title: '한국은행 기준금리 변경 이력', description: '한국은행이 공개하는 기준금리 변경일자와 변경 후 금리 수준을 설명하는 데이터셋입니다.',
  provider: '한국은행', sourceUrl: 'https://www.bok.or.kr/portal/singl/baseRate/list.do?dataSeCd=01&menuNo=200643',
  category: '경제·금융', updateFrequency: '기준금리 변경 시', referenceDate: null,
  terms: '원문에 명시된 이용 조건을 확인해주세요.', tags: ['기준금리', '통화정책', '시계열'],
  columns: [
    { name: 'change_date', dataType: 'DATE', description: '공식 원문의 기준금리 변경일자', unit: '', required: true },
    { name: 'base_rate', dataType: 'DECIMAL(5,2)', description: '변경 후 기준금리', unit: '%', required: true },
  ], publish: false, version: null,
});
