'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  {
    group: 'Principal',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutIcon },
    ],
  },
  {
    group: 'Financeiro',
    items: [
      { href: '/financeiro-pf', label: 'Pessoa Física', icon: UserIcon },
      { href: '/financeiro-pj', label: 'Pessoa Jurídica', icon: BuildingIcon },
    ],
  },
  {
    group: 'Operacional',
    items: [
      { href: '/agenda', label: 'Agenda', icon: CalendarIcon },
      { href: '/tarefas', label: 'Tarefas', icon: CheckIcon },
      { href: '/metas', label: 'Metas', icon: TargetIcon },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/auth');
  }

  return (
    <aside className="fixed left-0 top-0 h-full w-56 bg-surface-1 border-r border-border flex flex-col z-40">
      {/* Logo */}
      <div className="px-4 py-4 border-b border-border">
        <Link href="/dashboard" className="flex items-center gap-2.5 group">
          <div className="w-7 h-7 bg-accent-blue rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-accent-blue-dim transition-colors">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <rect x="2" y="2" width="5" height="5" rx="1" fill="white" fillOpacity="0.9"/>
              <rect x="9" y="2" width="5" height="5" rx="1" fill="white" fillOpacity="0.5"/>
              <rect x="2" y="9" width="5" height="5" rx="1" fill="white" fillOpacity="0.5"/>
              <rect x="9" y="9" width="5" height="5" rx="1" fill="white" fillOpacity="0.9"/>
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-text-primary tracking-tight leading-none">Command</p>
            <p className="text-xs text-text-muted leading-none mt-0.5">Center</p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-4 space-y-5 overflow-y-auto">
        {NAV_ITEMS.map((group) => (
          <div key={group.group}>
            <p className="section-title px-2 mb-2">{group.group}</p>
            <div className="space-y-0.5">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(href + '/');
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      'flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-medium transition-all duration-150',
                      active
                        ? 'bg-accent-blue/12 text-accent-blue border border-accent-blue/15'
                        : 'text-text-secondary hover:bg-surface-3 hover:text-text-primary'
                    )}
                  >
                    <Icon size={15} active={active} />
                    {label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-2 py-3 border-t border-border">
        <button
          onClick={handleLogout}
          className="flex items-center gap-2.5 w-full px-2.5 py-2 rounded-xl text-sm font-medium text-text-muted hover:bg-surface-3 hover:text-accent-red transition-all duration-150"
        >
          <LogoutIcon size={15} active={false} />
          Sair
        </button>
      </div>
    </aside>
  );
}

// Icons
function LayoutIcon({ size, active }: { size: number; active: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={active ? 'text-accent-blue' : 'text-current'}>
      <rect x="1" y="1" width="6" height="6" rx="1.5" fill="currentColor" fillOpacity={active ? "1" : "0.7"}/>
      <rect x="9" y="1" width="6" height="6" rx="1.5" fill="currentColor" fillOpacity="0.4"/>
      <rect x="1" y="9" width="6" height="6" rx="1.5" fill="currentColor" fillOpacity="0.4"/>
      <rect x="9" y="9" width="6" height="6" rx="1.5" fill="currentColor" fillOpacity="0.7"/>
    </svg>
  );
}

function UserIcon({ size, active }: { size: number; active: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={active ? 'text-accent-blue' : 'text-current'}>
      <circle cx="8" cy="5" r="3" stroke="currentColor" strokeWidth="1.5" fillOpacity="0"/>
      <path d="M2 13.5C2 11 4.686 9 8 9s6 2 6 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  );
}

function BuildingIcon({ size, active }: { size: number; active: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={active ? 'text-accent-blue' : 'text-current'}>
      <rect x="2" y="3" width="8" height="11" rx="1" stroke="currentColor" strokeWidth="1.5" fillOpacity="0"/>
      <path d="M10 6h3a1 1 0 011 1v7H10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M5 7h2M5 10h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  );
}

function CalendarIcon({ size, active }: { size: number; active: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={active ? 'text-accent-blue' : 'text-current'}>
      <rect x="1.5" y="2.5" width="13" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" fillOpacity="0"/>
      <path d="M1.5 6.5h13" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M5 1.5v2M11 1.5v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <rect x="4" y="9" width="2" height="2" rx="0.5" fill="currentColor" fillOpacity="0.7"/>
      <rect x="7" y="9" width="2" height="2" rx="0.5" fill="currentColor" fillOpacity="0.7"/>
    </svg>
  );
}

function CheckIcon({ size, active }: { size: number; active: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={active ? 'text-accent-blue' : 'text-current'}>
      <path d="M3 4h7M3 8h10M3 12h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="12.5" cy="11.5" r="2.5" stroke="currentColor" strokeWidth="1.5" fillOpacity="0"/>
      <path d="M11.5 11.5l.8.8 1.2-1.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function TargetIcon({ size, active }: { size: number; active: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={active ? 'text-accent-blue' : 'text-current'}>
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" fillOpacity="0"/>
      <circle cx="8" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.5" fillOpacity="0" strokeOpacity="0.5"/>
      <circle cx="8" cy="8" r="1" fill="currentColor"/>
    </svg>
  );
}

function LogoutIcon({ size, active }: { size: number; active: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <path d="M6 2H3a1 1 0 00-1 1v10a1 1 0 001 1h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M11 5l3 3-3 3M14 8H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}
