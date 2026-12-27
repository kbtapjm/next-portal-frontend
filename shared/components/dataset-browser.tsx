'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import UpcomingPage from './upcoming-menu';
import DatasetDetail from './dataset-detail';
import DatasetEditor from './dataset-editor';
import { buttonClass, fieldClass, primaryClass, statusLabels, type Dataset, type DatasetApi, type DatasetInput, type DatasetPage } from '../datasets';

export default function DatasetBrowser({ api, admin = false, canRead, canCreate, canReview = false, userId, userMenu }: {
  userMenu?: { tab: 'catalog' | 'mine' | 'favorites'; label: string; onSubmitted: () => void };
  api: DatasetApi; admin?: boolean; canRead: boolean; canCreate: boolean; canReview?: boolean; userId: number;
}) {
  const [internalTab, setTab] = useState<'catalog' | 'mine' | 'pending' | 'favorites'>('catalog');
  const tab = userMenu?.tab ?? internalTab;
  const [query, setQuery] = useState({ keyword: '', category: '', tag: '', status: '' });
  const [filter, setFilter] = useState(query);
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<DatasetPage | null>(null);
  const [selected, setSelected] = useState<Dataset | null>(null);
  const [editor, setEditor] = useState<{ initial?: Dataset } | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(canRead);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const selection = useRef(0);
  useEffect(() => {
    if (!canRead || tab === 'favorites') return;
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page), size: '12' });
    if (filter.keyword) params.set('keyword', filter.keyword);
    if (tab !== 'mine') {
      if (filter.category) params.set('category', filter.category);
      if (filter.tag) params.set('tag', filter.tag);
    }
    if (admin && tab === 'pending') params.set('status', 'PENDING');
    else if ((admin || tab === 'mine') && filter.status) params.set('status', filter.status);
    const resource = tab === 'mine' ? '/datasets/mine' : '/datasets';
    void api<DatasetPage>(`${resource}?${params}`).then(value => { if (!cancelled) setResult(value); })
      .catch(failure => { if (!cancelled) { setResult(null); setError(failure instanceof Error ? failure.message : '조회하지 못했습니다.'); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [api, admin, canRead, filter, page, revision, tab]);
  function resetDetail() { selection.current++; setSelected(null); setEditor(null); setReason(''); setError(''); }
  function switchTab(value: typeof tab) { if (value === tab) return; resetDetail(); setLoading(canRead); setTab(value); setPage(0); setResult(null); }
  function search(event: FormEvent<HTMLFormElement>) { event.preventDefault(); resetDetail(); setLoading(canRead); setPage(0); setFilter({ ...query }); setRevision(value => value + 1); }
  async function open(id: number) {
    const request = ++selection.current;
    setBusy(true); setError(''); setNotice('');
    try { const dataset = await api<Dataset>(`/datasets/${id}`); if (request === selection.current) { setSelected(dataset); setReason(''); } }
    catch (failure) { if (request === selection.current) setError(failure instanceof Error ? failure.message : '조회하지 못했습니다.'); }
    finally { if (request === selection.current) setBusy(false); }
  }
  async function save(input: DatasetInput) {
    const target = editor?.initial;
    await api<Dataset>(target ? `/datasets/${target.id}` : '/datasets', { method: target ? 'PUT' : 'POST', body: JSON.stringify(input) });
    resetDetail();
    if (!userMenu) setNotice(admin ? '데이터셋을 저장했습니다.' : '승인 신청을 접수했습니다. 내 데이터셋에서 상태를 확인하세요.');
    setLoading(canRead); setRevision(value => value + 1); setPage(0); if (userMenu) userMenu.onSubmitted();
    else if (!admin) setTab('mine');
  }
  async function mutate(action: 'APPROVE' | 'REJECT' | 'WITHDRAW') {
    if (!selected) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const updated = await api<Dataset>(`/datasets/${selected.id}/${action === 'WITHDRAW' ? 'withdraw' : 'reviews'}`, {
        method: action === 'WITHDRAW' ? 'PUT' : 'POST',
        body: JSON.stringify(action === 'WITHDRAW' ? { version: selected.version } : { decision: action, reason, version: selected.version }),
      });
      setSelected(updated); setReason(''); setLoading(canRead); setRevision(value => value + 1); setNotice('처리했습니다.');
    } catch (failure) { setError(failure instanceof Error ? failure.message : '처리하지 못했습니다. 최신 내용을 다시 조회해주세요.'); }
    finally { setBusy(false); }
  }
  const own = selected?.ownerId === userId;
  const editable = selected && canCreate && (admin || own);
  const navigation = userMenu ? null : <nav aria-label={admin ? '데이터셋 관리 탭' : '데이터 탐색 메뉴'} className="flex flex-wrap gap-2 border-b border-line pb-3">
      <button type="button" disabled={busy} aria-current={tab === 'catalog' ? 'page' : undefined} className={tab === 'catalog' ? primaryClass : buttonClass} onClick={() => switchTab('catalog')}>{admin ? '전체 데이터셋' : '데이터 카탈로그'}</button>
      <button type="button" disabled={busy} aria-current={(tab === 'mine' || tab === 'pending') ? 'page' : undefined} className={(tab === 'mine' || tab === 'pending') ? primaryClass : buttonClass} onClick={() => switchTab(admin ? 'pending' : 'mine')}>{admin ? '등록 승인' : '내 데이터셋'}</button>
      {!admin && canRead && <button type="button" disabled={busy} aria-current={tab === 'favorites' ? 'page' : undefined}
        className={tab === 'favorites' ? primaryClass : buttonClass} onClick={() => switchTab('favorites')}>관심 데이터</button>}
    </nav>;
  if (tab === 'favorites' && canRead) return <div className="space-y-6">
    {navigation}
    <UpcomingPage title="관심 데이터" description="자주 찾는 데이터셋을 저장하고 모아 보는 기능을 준비 중입니다." />
  </div>;
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-bold tracking-[2px] text-muted">DATA CATALOG</p><h1 className="mt-3 text-3xl font-bold tracking-tight">{admin ? '데이터셋 관리' : userMenu?.label ?? '데이터 카탈로그'}</h1><p className="mt-3 text-sm leading-6 text-muted">데이터의 구조와 출처를 확인하고 필요한 자료를 찾아보세요.</p></div>{canCreate && <button type="button" className={primaryClass} disabled={busy} onClick={() => { resetDetail(); setNotice(''); setEditor({}); }}>데이터셋 등록</button>}</div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-paper p-4 text-sm text-portal-green">{notice}</p>}
    {navigation}
    {editor ? <DatasetEditor initial={editor.initial} admin={admin} onSave={save} onCancel={resetDetail} /> : selected ? <>
      <DatasetDetail dataset={selected} onBack={resetDetail} />
      <div className="flex flex-wrap gap-3">{editable && <button type="button" disabled={busy} className={buttonClass} onClick={() => setEditor({ initial: selected })}>수정{!admin ? '·재신청' : ''}</button>}
        {editable && selected.status !== 'DRAFT' && <button type="button" disabled={busy} className={buttonClass} onClick={() => void mutate('WITHDRAW')}>{selected.status === 'APPROVED' ? '공개 중단' : '신청 취소'}</button>}
        <button type="button" disabled={busy} className={buttonClass} onClick={() => void open(selected.id)}>최신 내용 조회</button>
      </div>
      {admin && canReview && selected.status === 'PENDING' && <section aria-label="승인 검토" className="space-y-4 rounded-xl border border-line bg-white p-5"><h3 className="font-semibold">등록 승인·반려</h3><label className="grid gap-2 text-sm">검토 의견 (반려 시 필수)<textarea className={fieldClass} maxLength={1000} rows={3} value={reason} disabled={busy} onChange={event => setReason(event.target.value)} /></label><div className="flex gap-3"><button type="button" className={primaryClass} disabled={busy} onClick={() => void mutate('APPROVE')}>승인</button><button type="button" className={buttonClass} disabled={busy || !reason.trim()} onClick={() => void mutate('REJECT')}>반려</button></div></section>}
    </> : !canRead ? <p className="rounded-xl border border-line bg-white p-6 text-sm text-muted">데이터셋 조회 권한이 없습니다. 허용된 등록 작업은 상단 버튼을 이용하세요.</p> : <>
      <form onSubmit={search} className="grid gap-3 rounded-xl border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="grid gap-2 text-xs">이름·설명·출처<input className={fieldClass} maxLength={200} value={query.keyword} onChange={event => setQuery({ ...query, keyword: event.target.value })} /></label>
        {tab !== 'mine' && <><label className="grid gap-2 text-xs">카테고리<input className={fieldClass} maxLength={100} value={query.category} onChange={event => setQuery({ ...query, category: event.target.value })} /></label><label className="grid gap-2 text-xs">태그<input className={fieldClass} maxLength={50} value={query.tag} onChange={event => setQuery({ ...query, tag: event.target.value })} /></label></>}
        {(tab === 'mine' || admin && tab !== 'pending') && <label className="grid gap-2 text-xs">상태<select className={fieldClass} value={query.status} onChange={event => setQuery({ ...query, status: event.target.value })}><option value="">전체</option>{Object.entries(statusLabels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}</select></label>}
        <button className={`${primaryClass} self-end`} disabled={loading}>검색</button>
      </form>
      {loading ? <p role="status" className="p-6 text-sm text-muted">데이터셋을 불러오고 있습니다…</p> : <>
        <p role="status" className="text-sm text-muted">총 {result?.totalElements ?? 0}건</p>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{result?.content.map(dataset => <article key={dataset.id} className="flex flex-col rounded-xl border border-line bg-white p-5"><div className="flex justify-between gap-3 text-xs text-muted"><span>{dataset.category}</span><span>{statusLabels[dataset.status]}</span></div><h2 className="mt-4 text-lg font-semibold">{dataset.title}</h2><p className="mt-3 line-clamp-3 text-sm leading-6 text-muted">{dataset.description}</p><p className="mt-4 text-xs text-muted">{dataset.provider}</p><div className="mt-4 flex flex-wrap gap-2">{dataset.tags.map(tag => <span key={tag} className="rounded bg-paper px-2 py-1 text-xs text-portal-green">#{tag}</span>)}</div><button type="button" className={`${buttonClass} mt-5 w-full`} disabled={busy} onClick={() => void open(dataset.id)}>상세 보기</button></article>)}</div>
        {!result?.content.length && !error && <p className="rounded-xl border border-line bg-white p-10 text-center text-sm text-muted">조건에 맞는 데이터셋이 없습니다.</p>}
        {result && result.totalPages > 1 && <nav aria-label="데이터셋 페이지" className="flex items-center justify-center gap-4"><button type="button" className={buttonClass} disabled={page === 0 || busy} onClick={() => setPage(value => value - 1)}>이전</button><span className="text-sm">{page + 1} / {result.totalPages}</span><button type="button" className={buttonClass} disabled={page + 1 >= result.totalPages || busy} onClick={() => setPage(value => value + 1)}>다음</button></nav>}
      </>}
    </>}
  </div>;
}
