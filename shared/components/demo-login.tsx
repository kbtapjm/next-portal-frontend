'use client';

import { useEffect, useState } from 'react';
import { fieldClass } from '../datasets';

type Account = { id: string; label: string };

export default function DemoLogin({ busy, onLogin }: { busy: boolean; onLogin: (id: string) => Promise<void> }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selected, setSelected] = useState('');
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;
    const controller = new AbortController();
    void fetch('/api/dev-login', { cache: 'no-store', signal: controller.signal }).then(async response => {
      if (!response.ok) return;
      const body = await response.json() as { accounts: Account[] };
      if (!controller.signal.aborted) setAccounts(body.accounts);
    }).catch(() => {});
    return () => controller.abort();
  }, []);
  if (accounts.length === 0) return null;
  async function choose(id: string) {
    if (!id || busy) return;
    setSelected(id);
    try { await onLogin(id); } finally { setSelected(''); }
  }
  return <div className="space-y-3 rounded-xl border border-line bg-paper p-4">
    <label className="grid gap-2 text-sm font-semibold">데모 계정으로 빠른 로그인
      <select className={fieldClass} value={selected} disabled={busy} onChange={event => void choose(event.target.value)}>
        <option value="">계정을 선택하세요</option>
        {accounts.map(account => <option key={account.id} value={account.id}>{account.label}</option>)}
      </select>
    </label>
    <p className="text-xs leading-5 text-muted">로컬 개발용입니다. 계정을 선택하면 바로 로그인합니다.</p>
  </div>;
}
