'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/auth';

const navItems = {
  admin: [
    { href: '/dashboard', label: 'Dashboard', icon: '📊' },
    { href: '/jobs', label: 'All Jobs', icon: '📋' },
    { href: '/jobs/new', label: 'Create Job', icon: '➕' },
    { href: '/users', label: 'Users', icon: '👥' },
    { href: '/notifications', label: 'Notifications', icon: '🔔' },
  ],
  technician: [
    { href: '/dashboard', label: 'Dashboard', icon: '📊' },
    { href: '/jobs', label: 'My Jobs', icon: '🔧' },
    { href: '/notifications', label: 'Notifications', icon: '🔔' },
  ],
  client: [
    { href: '/dashboard', label: 'Dashboard', icon: '📊' },
    { href: '/jobs', label: 'My Jobs', icon: '📋' },
    { href: '/jobs/new', label: 'Request Job', icon: '➕' },
    { href: '/notifications', label: 'Notifications', icon: '🔔' },
  ],
};

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  if (!user) return null;

  const items = navItems[user.role] || [];
  const roleColors = { admin: '#6366f1', technician: '#10b981', client: '#f59e0b' };

  return (
    <aside style={{ width: 240, background: 'var(--surface)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', height: '100vh', position: 'sticky', top: 0 }}>
      {/* Logo */}
      <div style={{ padding: '24px 20px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, background: 'var(--accent)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>⚡</div>
          <span style={{ fontSize: 18, fontWeight: 700 }}>FieldOps</span>
        </div>
      </div>

      {/* User badge */}
      <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: roleColors[user.role] + '22', border: `1px solid ${roleColors[user.role]}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 600, color: roleColors[user.role] }}>
            {user.name[0].toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div>
            <div style={{ fontSize: 11, color: roleColors[user.role], textTransform: 'uppercase', letterSpacing: '0.05em' }}>{user.role}</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {items.map(item => {
          const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 8, textDecoration: 'none', color: active ? '#fff' : 'var(--text-muted)', background: active ? 'var(--accent)' : 'transparent', fontSize: 14, fontWeight: active ? 500 : 400, transition: 'all 0.15s' }}>
              <span>{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div style={{ padding: '12px 12px', borderTop: '1px solid var(--border)' }}>
        <button onClick={logout} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 8, border: 'none', background: 'transparent', color: 'var(--text-muted)', fontSize: 14, cursor: 'pointer', textAlign: 'left' }}>
          <span>🚪</span> Sign out
        </button>
      </div>
    </aside>
  );
}
