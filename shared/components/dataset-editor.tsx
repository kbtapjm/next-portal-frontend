'use client';

import { useState, type FormEvent } from 'react';
import { buttonClass, emptyInput, fieldClass, primaryClass, rateExample, type Dataset, type DatasetColumn, type DatasetInput } from '../datasets';

export default function DatasetEditor({ initial, admin = false, onSave, onCancel }: {
  initial?: Dataset; admin?: boolean; onSave: (input: DatasetInput) => Promise<void>; onCancel: () => void;
}) {
  const [value, setValue] = useState<DatasetInput>(() => initial ? {
    title: initial.title, description: initial.description, provider: initial.provider, sourceUrl: initial.sourceUrl,
    category: initial.category, updateFrequency: initial.updateFrequency, referenceDate: initial.referenceDate,
    terms: initial.terms, tags: initial.tags, columns: initial.columns, version: initial.version, publish: initial.status === 'APPROVED',
  } : emptyInput());
  const [tags, setTags] = useState(initial?.tags.join(', ') ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  function column(index: number, update: Partial<DatasetColumn>) {
    setValue(previous => ({ ...previous, columns: previous.columns.map((item, position) => position === index ? { ...item, ...update } : item) }));
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await onSave({ ...value, publish: admin && value.publish, tags: tags.split(',').map(tag => tag.trim()).filter(Boolean) });
    } catch (failure) { setError(failure instanceof Error ? failure.message : '저장하지 못했습니다.'); }
    finally { setBusy(false); }
  }
  return <section className="rounded-xl border border-line bg-white p-5 md:p-7">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">{initial ? '데이터셋 수정' : '데이터셋 등록'}</h2>
      {!initial && <button type="button" className={buttonClass} disabled={busy} onClick={() => { const sample = rateExample(); setValue(sample); setTags(sample.tags.join(', ')); }}>기준금리 예시 불러오기</button>}
    </div>
    <p className="mb-6 text-sm leading-6 text-muted">데이터의 설명·컬럼·출처를 등록합니다. 원본 데이터의 행을 입력하거나 업로드하는 화면은 아닙니다.</p>
    <form onSubmit={submit}><fieldset disabled={busy} className="space-y-5"><legend className="sr-only">데이터셋 메타데이터</legend>
      <label className="grid gap-2 text-sm font-medium">이름 *<input className={fieldClass} required maxLength={200} value={value.title} onChange={event => setValue({ ...value, title: event.target.value })} /></label>
      <label className="grid gap-2 text-sm font-medium">설명 *<textarea className={fieldClass} required rows={4} maxLength={4000} value={value.description} onChange={event => setValue({ ...value, description: event.target.value })} /></label>
      <div className="grid gap-5 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium">제공기관·출처 *<input className={fieldClass} required maxLength={200} value={value.provider} onChange={event => setValue({ ...value, provider: event.target.value })} /></label>
        <label className="grid gap-2 text-sm font-medium">카테고리 *<input className={fieldClass} required maxLength={100} placeholder="예: 경제·금융" value={value.category} onChange={event => setValue({ ...value, category: event.target.value })} /></label>
      </div>
      <label className="grid gap-2 text-sm font-medium">원문 링크 *<input className={fieldClass} type="url" required maxLength={2000} placeholder="https://..." value={value.sourceUrl} onChange={event => setValue({ ...value, sourceUrl: event.target.value })} /></label>
      <label className="grid gap-2 text-sm font-medium">태그<small className="font-normal text-muted">쉼표로 구분합니다. 최대 20개, 태그당 50자입니다.</small><input className={fieldClass} value={tags} onChange={event => setTags(event.target.value)} placeholder="기준금리, 통화정책, 시계열" /></label>
      <div className="grid gap-5 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium">갱신 주기<input className={fieldClass} maxLength={200} value={value.updateFrequency} onChange={event => setValue({ ...value, updateFrequency: event.target.value })} /></label>
        <label className="grid gap-2 text-sm font-medium">정보 기준일<input className={fieldClass} type="date" value={value.referenceDate ?? ''} onChange={event => setValue({ ...value, referenceDate: event.target.value || null })} /></label>
      </div>
      <label className="grid gap-2 text-sm font-medium">이용 조건<textarea className={fieldClass} rows={2} maxLength={2000} value={value.terms} onChange={event => setValue({ ...value, terms: event.target.value })} /></label>
      <div className="space-y-4 border-t border-line pt-5"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">컬럼 명세 *</h3>
        <button type="button" className={buttonClass} disabled={value.columns.length >= 200} onClick={() => setValue({ ...value, columns: [...value.columns, { name: '', dataType: 'STRING', description: '', unit: '', required: false }] })}>컬럼 추가</button>
      </div><datalist id="dataset-types">{['STRING', 'INTEGER', 'DECIMAL', 'DATE', 'DATETIME', 'BOOLEAN'].map(type => <option key={type} value={type} />)}</datalist>
      {value.columns.map((item, index) => <fieldset key={index} className="space-y-3 rounded-lg border border-line bg-paper p-4"><legend className="px-1 text-sm font-semibold">컬럼 {index + 1}</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-2 text-xs">컬럼명 *<input className={fieldClass} required maxLength={100} value={item.name} onChange={event => column(index, { name: event.target.value })} /></label>
          <label className="grid gap-2 text-xs">타입 *<input className={fieldClass} required list="dataset-types" maxLength={80} value={item.dataType} onChange={event => column(index, { dataType: event.target.value })} /></label>
          <label className="grid gap-2 text-xs">단위<input className={fieldClass} maxLength={100} value={item.unit} onChange={event => column(index, { unit: event.target.value })} /></label>
        </div>
        <label className="grid gap-2 text-xs">컬럼 설명<input className={fieldClass} maxLength={1000} value={item.description} onChange={event => column(index, { description: event.target.value })} /></label>
        <div className="flex items-center justify-between gap-3"><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={item.required} onChange={event => column(index, { required: event.target.checked })} />필수 값</label>
          <button type="button" className={buttonClass} disabled={value.columns.length === 1} onClick={() => setValue({ ...value, columns: value.columns.filter((_, position) => position !== index) })}>컬럼 삭제</button>
        </div>
      </fieldset>)}</div>
      {admin ? <label className="flex items-center gap-3 rounded-lg bg-paper p-4 text-sm"><input type="checkbox" checked={value.publish} onChange={event => setValue({ ...value, publish: event.target.checked })} />저장 후 바로 공개</label>
        : <p className="rounded-lg bg-paper p-4 text-sm leading-6 text-muted">관리자 승인 후 카탈로그에 공개됩니다. 공개된 데이터셋을 수정하면 재승인 전까지 카탈로그에서 제외됩니다.</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-3"><button type="button" className={buttonClass} onClick={onCancel}>취소</button><button className={primaryClass}>{busy ? '저장 중…' : admin ? '저장' : '승인 신청'}</button></div>
    </fieldset></form>
  </section>;
}
