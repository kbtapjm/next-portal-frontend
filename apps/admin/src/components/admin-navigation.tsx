'use client';

export type AdminPage = 'dashboard' | 'categories' | 'datasets' | 'members' | 'roles' | 'menus';
export type AdminMenuItem = { id: string; label: string; screen?: AdminPage };
export type AdminMenuGroup = { id: string; label: string; children: AdminMenuItem[] };

export default function AdminNavigation({ groups, canManageMenus, screen, expandedGroups, onToggle, onSelect, idPrefix, label, compact = false, disabled = false, className = '' }: {
  groups: AdminMenuGroup[];
  canManageMenus: boolean;
  screen: string;
  expandedGroups: string[];
  onToggle: (groupId: string) => void;
  onSelect: (page: string) => void;
  idPrefix: string;
  label: string;
  compact?: boolean;
  disabled?: boolean;
  className?: string;
}) {

  const fixed: AdminMenuItem[] = [{ id: 'dashboard', label: '대시보드' }];
  if (canManageMenus) fixed.push({ id: 'menus', label: '메뉴 관리' });

  return <nav aria-label={label} className={className}>
    <ul className={compact ? 'grid gap-2 sm:grid-cols-2' : 'space-y-3'}>
      {fixed.map(item => (
        <li key={item.id} className={compact ? 'rounded-lg border border-line bg-white p-1 sm:col-span-2' : ''}>
          <button type="button" disabled={disabled} aria-current={screen === item.id ? 'page' : undefined}
            onClick={() => onSelect(item.id)}
            className="w-full cursor-pointer rounded-lg px-3 py-3 text-left text-sm font-semibold hover:bg-paper focus-visible:outline-portal-green disabled:opacity-45 aria-[current=page]:bg-[#edf3e9] aria-[current=page]:text-portal-green">
            {item.label}
          </button>
        </li>
      ))}
      {groups.map(group => {
        const expanded = expandedGroups.includes(group.id);
        const active = group.children.some(item => item.id === screen);
        const childrenId = `${idPrefix}-${group.id}-children`;
        return <li key={group.id} className={compact ? 'min-w-0 rounded-lg border border-line bg-white p-1' : ''}>
          <button type="button" aria-expanded={expanded} aria-controls={childrenId} disabled={disabled} onClick={() => onToggle(group.id)}
            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-3 text-left text-sm font-semibold transition-colors hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-portal-green disabled:opacity-45 ${active ? 'text-portal-green' : 'text-ink'}`}>
            <span className="min-w-0 break-words">{group.label}</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={`size-4 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}><path d="m6 9 6 6 6-6" /></svg>
          </button>
          <ul id={childrenId} hidden={!expanded} className="mt-1 ml-3 space-y-1 border-l border-line pl-3 pb-1">
            {group.children.map(item => <li key={item.id}>
              <button type="button" aria-current={screen === item.id ? 'page' : undefined} disabled={disabled} onClick={() => onSelect(item.id)}
                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm break-all transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-portal-green disabled:opacity-45 ${screen === item.id ? 'bg-[#edf3e9] font-semibold text-portal-green' : 'text-muted hover:bg-paper hover:text-ink'}`}>
                <span aria-hidden="true" className={`size-1 shrink-0 rounded-full ${screen === item.id ? 'bg-portal-green' : 'bg-[#bdc8be]'}`} />{item.label}
              </button>
            </li>)}
          </ul>
        </li>;
      })}
    </ul>
  </nav>;
}
