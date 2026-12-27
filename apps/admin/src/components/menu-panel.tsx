import { useState, type FormEvent } from 'react';
import { api, messageOf } from '@/lib/api';
import { useResource } from '@/lib/use-resource';
import {
  buttonClass, eyebrowClass, Feedback, fieldClass, labelClass, Modal, primaryClass,
  RefreshButton, TableAction, tableClass,
} from './admin-ui';

type Portal = 'ADMIN' | 'USER';
type Menu = {
  code: string;
  label: string;
  parentCode: string | null;
  screenCode: string | null;
  displayOrder: number;
  visible: boolean;
  version: number;
};

const screens: Record<Portal, Record<string, string>> = {
  ADMIN: { datasets: '데이터셋 관리', categories: '카테고리 관리', members: '사용자 관리', roles: '역할·권한 관리' },
  USER: { catalog: '데이터 카탈로그', mine: '내 데이터셋', favorites: '관심 데이터', account: '내 정보' },
};

export default function MenuPanel({ onChanged }: { onChanged: () => void }) {
  const [portal, setPortal] = useState<Portal>('ADMIN');
  const [busy, setBusy] = useState(false);
  const settings = useResource<Menu[]>(`/menus/settings?portal=${portal}`);
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={eyebrowClass}>NAVIGATION</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">메뉴 관리<span className="text-[#8caf44]">.</span></h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">상위 그룹을 숨기면 하위 메뉴도 함께 숨겨집니다.</p>
        </div>
        <RefreshButton label="메뉴 설정 새로고침" loading={settings.loading || busy} onClick={settings.reload} />
      </div>
      <nav aria-label="관리할 포탈" className="flex gap-2 border-b border-line pb-3">
        {(['ADMIN', 'USER'] as const).map(value => (
          <button key={value} type="button" aria-pressed={portal === value} disabled={busy}
            className={portal === value ? primaryClass : buttonClass} onClick={() => setPortal(value)}>
            {value === 'ADMIN' ? '관리자 메뉴' : '사용자 메뉴'}
          </button>
        ))}
      </nav>
      <Feedback message={settings.error} />
      {settings.loading && <p role="status" className="text-sm text-muted">메뉴 설정을 불러오고 있습니다…</p>}
      {settings.data && <MenuList key={portal} portal={portal} initial={settings.data} busy={busy}
        setBusy={setBusy} onChanged={onChanged} reload={settings.reload} />}
    </>
  );
}

function MenuList({ portal, initial, busy, setBusy, onChanged, reload }: {
  portal: Portal; initial: Menu[]; busy: boolean; setBusy: (value: boolean) => void;
  onChanged: () => void; reload: () => void;
}) {
  const [items, setItems] = useState(initial);
  const [editor, setEditor] = useState<Menu | 'create' | null>(null);
  const [keyword, setKeyword] = useState('');
  const [visibility, setVisibility] = useState('all');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const groups = items.filter(item => !item.screenCode);
  const roots = items.filter(item => !item.parentCode);
  const rows = roots.flatMap(item => [item, ...items.filter(child => child.parentCode === item.code)]);
  const matches = rows.filter(item => {
    const parent = groups.find(group => group.code === item.parentCode);
    const visible = item.visible && (parent?.visible ?? true);
    return (visibility === 'all' || visible === (visibility === 'visible'))
      && `${item.label} ${item.code}`.toLowerCase().includes(keyword.trim().toLowerCase());
  });

  async function save(menu: Menu, create: boolean) {
    setBusy(true);
    setError('');
    setNotice('');
    const path = `/menus/settings?portal=${portal}`;
    try {
      if (create) {
        const { code, label, parentCode, screenCode, displayOrder, visible } = menu;
        await api<Menu>(path, { method: 'POST', body: JSON.stringify({ code, label, parentCode, screenCode, displayOrder, visible }) });
        reload();
      } else {
        const remaining = items.filter(item => item.code !== menu.code);
        const siblings = remaining.filter(item => item.parentCode === menu.parentCode);
        siblings.splice(menu.displayOrder - 1, 0, menu);
        const reordered = [null, ...groups.map(group => group.code)].flatMap(parent =>
          (parent === menu.parentCode ? siblings : remaining.filter(item => item.parentCode === parent))
            .map((item, index) => ({ ...item, displayOrder: index + 1 }))
        );
        const updated = await api<Menu[]>(path, { method: 'PUT', body: JSON.stringify({ items: reordered }) });
        setItems(updated);
        setNotice('메뉴 설정을 저장했습니다.');
      }
      setEditor(null);
      if (portal === 'ADMIN') onChanged();
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="overflow-hidden rounded-xl border border-line bg-white">
        <div className="flex flex-wrap items-center gap-3 p-5">
          <input type="search" className={`${fieldClass} min-w-40 flex-1`} placeholder="메뉴명 또는 코드 검색"
            aria-label="메뉴명 또는 코드 검색" value={keyword} onChange={event => setKeyword(event.target.value)} />
          <select className={`${fieldClass} w-auto`} aria-label="노출 상태" value={visibility} onChange={event => setVisibility(event.target.value)}>
            <option value="all">전체 상태</option><option value="visible">노출</option><option value="hidden">숨김</option>
          </select>
          <button type="button" className={primaryClass} disabled={busy} onClick={() => { setError(''); setEditor('create'); }}>+ 메뉴 등록</button>
        </div>
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <caption className="sr-only">{portal === 'ADMIN' ? '관리자' : '사용자'} 메뉴 목록</caption>
            <thead><tr>
              <th>메뉴명</th><th className="text-center">코드</th><th>상위 메뉴</th><th>연결 화면</th>
              <th className="text-center">순서</th><th className="text-center">노출</th><th className="text-center">작업</th>
            </tr></thead>
            <tbody>{matches.map(item => {
              const parent = groups.find(group => group.code === item.parentCode);
              return (
                <tr key={item.code} className="hover:bg-paper/60">
                  <td className={item.screenCode ? '' : 'font-semibold'}>{item.label}</td>
                  <td className="text-center"><code className="text-xs text-muted">{item.code}</code></td>
                  <td>{parent?.label ?? '—'}</td>
                  <td>{item.screenCode ? screens[portal][item.screenCode] : '그룹'}</td>
                  <td className="text-center">{item.displayOrder}</td>
                  <td className="text-center">
                    <Visibility label={item.label} visible={item.visible} disabled={busy}
                      onChange={() => void save({ ...item, visible: !item.visible }, false)} />
                    {parent && !parent.visible && <p className="mt-1 text-xs text-muted">상위 메뉴 숨김</p>}
                  </td>
                  <td className="text-center">
                    <TableAction icon="edit" label={`${item.label} 수정`} onClick={() => { if (!busy) { setError(''); setEditor(item); } }}>수정</TableAction>
                  </td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
        {matches.length === 0 && <p className="p-8 text-center text-sm text-muted">조건에 맞는 메뉴가 없습니다.</p>}
      </section>
      <p className="text-xs leading-relaxed text-muted">메뉴 노출은 계정의 접근 권한에 영향을 주지 않습니다. 대시보드, 메뉴 관리, 로그아웃은 고정 항목입니다.</p>
      {!editor && <Feedback message={error} />}
      <Feedback message={notice} kind="success" />
      {editor && <MenuEditor portal={portal} items={items} menu={editor === 'create' ? undefined : editor} busy={busy}
        error={error} onClose={() => { setError(''); setEditor(null); }} onSave={save} />}
    </>
  );
}

function Visibility({ label, visible, disabled, onChange }: {
  label: string; visible: boolean; disabled: boolean; onChange: () => void;
}) {
  return (
    <button type="button" role="switch" aria-label={`${label} 노출`} aria-checked={visible} disabled={disabled}
      onClick={onChange} className={`inline-flex h-8 w-16 cursor-pointer items-center justify-between rounded-full px-1 text-xs font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-portal-green disabled:opacity-50 ${visible ? 'bg-portal-green' : 'flex-row-reverse bg-[#606d65]'}`}>
      <span className="flex-1">{visible ? 'ON' : 'OFF'}</span>
      <span aria-hidden="true" className="size-6 rounded-full bg-white" />
    </button>
  );
}

function MenuEditor({ portal, items, menu, busy, error, onClose, onSave }: {
  portal: Portal; items: Menu[]; menu?: Menu; busy: boolean; error: string;
  onClose: () => void; onSave: (menu: Menu, create: boolean) => Promise<void>;
}) {
  const groups = items.filter(item => !item.screenCode);
  const [draft, setDraft] = useState<Menu>(menu ?? {
    code: '', label: '', parentCode: null, screenCode: null, displayOrder: 1, visible: true, version: 0,
  });
  const count = (parent: string | null) => items.filter(item => item.parentCode === parent && item.code !== menu?.code).length + 1;
  function changeTarget(screenCode: string | null, parentCode: string | null) {
    setDraft({ ...draft, screenCode, parentCode, displayOrder: count(parentCode) });
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void onSave({ ...draft, label: draft.label.trim() }, !menu);
  }

  return (
    <Modal title={menu ? '메뉴 수정' : '메뉴 등록'} busy={busy} onClose={onClose}>
      <form className="space-y-5" onSubmit={submit}>
        <fieldset disabled={busy} className="space-y-4">
          <label className={labelClass}>메뉴명
            <input required maxLength={40} pattern=".*\S.*" className={fieldClass} value={draft.label}
              onChange={event => setDraft({ ...draft, label: event.target.value })} />
          </label>
          <label className={labelClass}>메뉴 코드
            <input required maxLength={30} pattern="[a-z][a-z0-9_]{0,29}" className={fieldClass} value={draft.code}
              disabled={!!menu} onChange={event => setDraft({ ...draft, code: event.target.value })} />
            {!menu && <small className="font-normal text-muted">영문 소문자로 시작하고 숫자와 밑줄을 사용할 수 있습니다.</small>}
          </label>
          <label className={labelClass}>연결 화면
            <select className={fieldClass} value={draft.screenCode ?? ''} disabled={!!menu && !menu.screenCode}
              onChange={event => {
                const screen = event.target.value || null;
                const parent = screen ? draft.parentCode ?? (portal === 'ADMIN' ? groups[0]?.code ?? null : null) : null;
                changeTarget(screen, parent);
              }}>
              {(!menu || !menu.screenCode) && <option value="">상위 그룹</option>}
              {Object.entries(screens[portal]).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
            </select>
          </label>
          {draft.screenCode && <label className={labelClass}>상위 메뉴
            <select className={fieldClass} required={portal === 'ADMIN'} value={draft.parentCode ?? ''}
              onChange={event => changeTarget(draft.screenCode, event.target.value || null)}>
              <option value="">{portal === 'USER' ? '없음 (1단계)' : '상위 그룹 선택'}</option>
              {groups.map(group => <option key={group.code} value={group.code}>{group.label}</option>)}
            </select>
          </label>}
          <div className="flex items-end gap-6">
            <label className={labelClass}>표시 순서
              <input required type="number" min={1} max={count(draft.parentCode)} className={`${fieldClass} w-28`}
                value={draft.displayOrder} onChange={event => setDraft({ ...draft, displayOrder: Number(event.target.value) })} />
            </label>
            <div className={labelClass}>노출 여부
              <Visibility label="메뉴" visible={draft.visible} disabled={busy} onChange={() => setDraft({ ...draft, visible: !draft.visible })} />
            </div>
          </div>
        </fieldset>
        <Feedback message={error} />
        <div className="flex justify-end gap-2">
          <button type="button" className={buttonClass} disabled={busy} onClick={onClose}>취소</button>
          <button type="submit" className={primaryClass} disabled={busy}>{busy ? '저장 중…' : '저장'}</button>
        </div>
      </form>
    </Modal>
  );
}
