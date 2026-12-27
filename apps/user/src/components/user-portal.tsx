'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, can, login, loginAsDemo, logout, messageOf, refreshSession, SessionExpiredError, type Member } from '@/lib/api';
import DemoLogin from './demo-login';
import DatasetBrowser from '../../../../shared/components/dataset-browser';
import { buttonClass, fieldClass, primaryClass } from '../../../../shared/datasets';

export default function UserPortal() {
  const [me, setMe] = useState<Member | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const authenticated = useRef(false);
  useEffect(() => {
    let cancelled = false;
    const expired = () => { setMe(null); if (authenticated.current) setError(new SessionExpiredError().message); authenticated.current = false; };
    window.addEventListener('portal:session-expired', expired);
    void refreshSession().then(() => api<Member>('/auth/me')).then(user => { if (!cancelled) { setMe(user); authenticated.current = true; } })
      .catch(failure => { if (!cancelled && !(failure instanceof SessionExpiredError)) setError(messageOf(failure)); })
      .finally(() => { if (!cancelled) setReady(true); });
    return () => { cancelled = true; window.removeEventListener('portal:session-expired', expired); };
  }, []);
  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    const form = new FormData(event.currentTarget);
    try { await login(String(form.get('email')), String(form.get('password'))); setMe(await api<Member>('/auth/me')); authenticated.current = true; }
    catch (failure) { setError(messageOf(failure)); } finally { setBusy(false); }
  }
  async function signInAsDemo(id: string) {
    setBusy(true); setError('');
    try { await loginAsDemo(id); setMe(await api<Member>('/auth/me')); authenticated.current = true; }
    catch (failure) { setError(messageOf(failure)); } finally { setBusy(false); }
  }
  async function signOut() {
    setBusy(true); setError('');
    try { await logout(); authenticated.current = false; setMe(null); }
    catch (failure) { setError(messageOf(failure)); } finally { setBusy(false); }
  }
  if (!ready) return <main className="grid min-h-screen place-items-center text-muted" role="status">세션을 확인하고 있습니다…</main>;
  if (!me) return <main className="grid min-h-screen lg:grid-cols-2"><section className="flex flex-col justify-between bg-ink p-8 text-white md:p-16"><strong className="text-sm tracking-widest">NEXT PORTAL</strong><div className="py-16"><p className="text-xs tracking-[3px] text-accent">FIND YOUR DATA</p><h1 className="mt-6 text-4xl leading-snug font-bold">데이터를 찾고,<br />그 의미를 이해하세요.</h1><p className="mt-6 text-sm leading-7 text-[#b8c9bf]">데이터의 구조와 출처부터 활용 방법까지.<br />검토된 데이터셋을 한곳에서 탐색하세요.</p></div><span className="text-xs text-[#b8c9bf]">DATA CATALOG · NEXT PORTAL</span></section><section className="grid place-items-center px-6 py-12"><form className="w-full max-w-sm space-y-5" onSubmit={signIn}><h2 className="text-3xl font-bold">사용자 로그인</h2><p className="text-sm leading-6 text-muted">관리자가 발급한 계정으로 시작하세요.</p><DemoLogin busy={busy} onLogin={signInAsDemo} /><label className="grid gap-2 text-sm">이메일<input className={fieldClass} type="email" name="email" autoComplete="username" maxLength={254} required disabled={busy} /></label><label className="grid gap-2 text-sm">비밀번호<input className={fieldClass} type="password" name="password" autoComplete="current-password" maxLength={72} required disabled={busy} /></label>{error && <p role="alert" className="text-sm text-red-700">{error}</p>}<button className={`${primaryClass} w-full`} disabled={busy}>{busy ? '로그인 중…' : '로그인'}</button></form></section></main>;
  return <UserWorkspace me={me} busy={busy} error={error} onLogout={signOut} />;
}

type UserScreen = 'catalog' | 'mine' | 'favorites' | 'account';
type UserMenu = { code: string; label: string; parentCode: string | null; screenCode: UserScreen | null };

const defaultMenus: UserMenu[] = [
  { code: 'user_catalog', label: '데이터 카탈로그', parentCode: null, screenCode: 'catalog' },
  { code: 'user_mine', label: '내 데이터셋', parentCode: null, screenCode: 'mine' },
  { code: 'user_favorites', label: '관심 데이터', parentCode: null, screenCode: 'favorites' },
  { code: 'user_account', label: '내 정보', parentCode: null, screenCode: 'account' },
];

function UserWorkspace({ me, busy, error, onLogout }: {
  me: Member; busy: boolean; error: string; onLogout: () => Promise<void>;
}) {
  const [menus, setMenus] = useState<UserMenu[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [menuError, setMenuError] = useState(false);
  const [notice, setNotice] = useState('');
  const canRead = can(me, 'dataset:read');
  const canCreate = can(me, 'dataset:submit');

  useEffect(() => {
    const controller = new AbortController();
    void api<UserMenu[]>('/menus', { signal: controller.signal }).then(rows => {
      if (!controller.signal.aborted) setMenus(rows);
    }).catch(() => {
      if (!controller.signal.aborted) {
        setMenus(defaultMenus);
        setMenuError(true);
      }
    });
    return () => controller.abort();
  }, []);

  const visible = (menus ?? []).filter(item => {
    if (item.screenCode === 'account' || !item.screenCode) return true;
    if (item.screenCode === 'favorites') return canRead;
    return canRead || canCreate;
  });
  const roots = visible.filter(item => !item.parentCode);
  const pages = roots.flatMap(root => root.screenCode ? [root] : visible.filter(item => item.parentCode === root.code));
  const active = pages.find(item => item.code === selected) ?? pages[0];
  const mine = pages.find(item => item.screenCode === 'mine');

  function select(item: UserMenu) {
    setNotice('');
    setSelected(item.code);
    setExpanded(null);
  }

  function link(item: UserMenu) {
    return (
      <button key={item.code} type="button" aria-current={item.code === active?.code ? 'page' : undefined}
        className={item.code === active?.code ? primaryClass : buttonClass} disabled={busy}
        onClick={() => select(item)}>{item.label}</button>
    );
  }

  return (
    <div className="min-h-screen">
      <a href="#portal-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3">본문으로 이동</a>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <button type="button" className="cursor-pointer text-sm font-bold tracking-widest" onClick={() => { setSelected(null); setExpanded(null); }}>NEXT PORTAL</button>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-muted sm:inline">{me.name}</span>
            <button type="button" className={buttonClass} onClick={() => void onLogout()} disabled={busy}>로그아웃</button>
          </div>
          <nav aria-label="사용자 메뉴" className="flex w-full flex-wrap gap-2">
            {roots.map(root => {
              if (root.screenCode) return link(root);
              const children = pages.filter(item => item.parentCode === root.code);
              if (!children.length) return null;
              const open = expanded === root.code;
              return (
                <div key={root.code} className="relative" onKeyDown={event => { if (event.key === 'Escape') setExpanded(null); }}>
                  <button type="button" className={active?.parentCode === root.code ? primaryClass : buttonClass}
                    aria-expanded={open} aria-controls={`group-${root.code}`} disabled={busy}
                    onClick={() => setExpanded(open ? null : root.code)}>
                    {root.label} <span aria-hidden="true">{open ? '▴' : '▾'}</span>
                  </button>
                  <div id={`group-${root.code}`} hidden={!open} className="mt-2 space-y-1 rounded-xl border border-line bg-white p-2 shadow-lg sm:absolute sm:left-0 sm:z-20 sm:min-w-full">
                    {children.map(item => <div key={item.code}>{link(item)}</div>)}
                  </div>
                </div>
              );
            })}
          </nav>
        </div>
      </header>
      <main id="portal-content" className="mx-auto max-w-7xl space-y-6 px-5 py-8 md:py-12">
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="rounded-lg bg-paper p-4 text-sm text-portal-green">{notice}</p>}
        {menuError && <p role="status" className="text-sm text-muted">메뉴를 불러오지 못해 기본 메뉴를 표시합니다.</p>}
        {!menus ? <p role="status">메뉴를 불러오고 있습니다…</p> : !active ? <p>표시할 메뉴가 없습니다.</p>
          : active.screenCode === 'account' ? (
            <section className="space-y-4 rounded-xl border border-line bg-white p-6">
              <h1 className="text-2xl font-bold">{active.label}</h1>
              <p>{me.name}</p><p className="text-sm text-muted">{me.email}</p>
              <p className="text-sm">역할: {me.roles.join(', ')}</p>
              <p className="text-sm break-words text-muted">권한: {me.permissions.join(', ')}</p>
            </section>
          ) : active.screenCode && (
            <DatasetBrowser key={active.code} api={api} canRead={canRead} canCreate={canCreate} userId={me.id}
              userMenu={{ tab: active.screenCode, label: active.label, onSubmitted: () => {
                if (mine) select(mine);
                setNotice('승인 신청을 접수했습니다.');
              } }} />
          )}
      </main>
    </div>
  );
}
