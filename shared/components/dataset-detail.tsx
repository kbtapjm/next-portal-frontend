'use client';

import { actionLabels, buttonClass, statusLabels, type Dataset } from '../datasets';

export default function DatasetDetail({ dataset, onBack }: { dataset: Dataset; onBack: () => void }) {
  return <article className="space-y-6 rounded-xl border border-line bg-white p-5 md:p-7">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs text-muted">{dataset.category} · {statusLabels[dataset.status]}</p><h2 className="mt-3 text-2xl font-bold tracking-tight">{dataset.title}</h2></div><button type="button" className={buttonClass} onClick={onBack}>목록으로</button></div>
    <p className="text-sm leading-7 whitespace-pre-wrap">{dataset.description}</p>
    <div className="flex flex-wrap gap-2">{dataset.tags.map(tag => <span key={tag} className="rounded-md bg-paper px-3 py-1 text-xs text-portal-green">#{tag}</span>)}</div>
    <dl className="grid gap-5 rounded-lg bg-paper p-5 text-sm sm:grid-cols-2">
      <div><dt className="text-muted">제공기관·출처</dt><dd className="mt-2">{dataset.provider}</dd></div>
      <div><dt className="text-muted">제공 방식</dt><dd className="mt-2">원문 링크 · 메타데이터 열람</dd></div>
      <div><dt className="text-muted">갱신 주기</dt><dd className="mt-2">{dataset.updateFrequency || '미등록'}</dd></div>
      <div><dt className="text-muted">정보 기준일</dt><dd className="mt-2">{dataset.referenceDate || '미등록'}</dd></div>
      <div className="sm:col-span-2"><dt className="text-muted">원문 링크</dt><dd className="mt-2 break-all"><a className="text-portal-green underline underline-offset-4" href={dataset.sourceUrl} target="_blank" rel="noopener noreferrer">{dataset.sourceUrl}<span className="sr-only"> (새 창)</span></a></dd></div>
      <div className="sm:col-span-2"><dt className="text-muted">이용 조건</dt><dd className="mt-2 whitespace-pre-wrap">{dataset.terms || '원문에서 확인해주세요.'}</dd></div>
    </dl>
    <section><h3 className="mb-4 text-lg font-semibold">데이터 사전·컬럼 명세</h3><div className="overflow-x-auto"><table className="w-full text-left text-sm"><caption className="sr-only">{dataset.title}의 컬럼 구조</caption><thead className="border-y border-line bg-paper"><tr>{['컬럼명', '타입', '설명', '단위', '필수'].map(label => <th key={label} scope="col" className="px-4 py-3 font-medium whitespace-nowrap">{label}</th>)}</tr></thead><tbody>{dataset.columns.map(column => <tr key={column.name} className="border-b border-line"><th scope="row" className="px-4 py-3 font-mono font-normal">{column.name}</th><td className="px-4 py-3 whitespace-nowrap">{column.dataType}</td><td className="min-w-48 px-4 py-3">{column.description || '—'}</td><td className="px-4 py-3">{column.unit || '—'}</td><td className="px-4 py-3">{column.required ? '예' : '아니요'}</td></tr>)}</tbody></table></div></section>
    <section className="rounded-lg border border-line p-5"><h3 className="font-semibold">데이터 원천</h3><p className="mt-3 text-sm leading-6">{dataset.provider} → {dataset.title}</p><p className="mt-2 text-xs leading-6 text-muted">등록자가 기재한 출처 정보입니다. 현재 자동 수집·가공 경로는 연결되어 있지 않습니다.</p></section>
    {dataset.reviews.length > 0 && <section><h3 className="mb-4 text-lg font-semibold">등록·검토 이력</h3><ol className="space-y-3">{dataset.reviews.map(review => <li key={review.id} className="rounded-lg border border-line p-4 text-sm"><div className="flex flex-wrap justify-between gap-2"><strong>{actionLabels[review.action] ?? review.action}</strong><time className="text-xs text-muted" dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleString('ko-KR')}</time></div>{review.reason && <p className="mt-3 whitespace-pre-wrap">{review.reason}</p>}</li>)}</ol></section>}
    <p className="border-t border-line pt-4 text-xs text-muted">등록 {new Date(dataset.createdAt).toLocaleDateString('ko-KR')} · 마지막 변경 {new Date(dataset.updatedAt).toLocaleString('ko-KR')}</p>
  </article>;
}
