'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

const typeIcons: Record<string, string> = {
  job_assigned: '🔧',
  job_status_changed: '🔄',
  job_created: '📋',
  note_added: '💬',
  job_completed: '✅',
  job_cancelled: '❌',
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications);
      setUnread(data.unreadCount);
    } catch { toast.error('Failed to load notifications'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const markRead = async (id: string) => {
    await api.patch(`/notifications/${id}/read`);
    fetch();
  };

  const markAll = async () => {
    await api.patch('/notifications/read-all');
    toast.success('All marked as read');
    fetch();
  };

  return (
    <div style={{ padding: '32px 40px', maxWidth: 700 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>Notifications</h1>
          {unread > 0 && <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>{unread} unread</p>}
        </div>
        {unread > 0 && (
          <button onClick={markAll} style={{ padding: '8px 16px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-muted)', fontSize: 13, cursor: 'pointer' }}>
            Mark all read
          </button>
        )}
      </div>

      {loading ? <div style={{ color: 'var(--text-muted)' }}>Loading...</div> :
       notifications.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🔔</div>
          <div>No notifications yet</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {notifications.map(n => (
            <div key={n._id} onClick={() => !n.read && markRead(n._id)}
              style={{ background: n.read ? 'var(--surface)' : 'var(--surface-2)', border: `1px solid ${n.read ? 'var(--border)' : 'var(--accent)'}`, borderRadius: 12, padding: 18, cursor: n.read ? 'default' : 'pointer', display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <div style={{ fontSize: 22, marginTop: 2 }}>{typeIcons[n.type] || '🔔'}</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ fontSize: 14, fontWeight: n.read ? 400 : 600 }}>{n.title}</div>
                  {!n.read && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)', flexShrink: 0, marginTop: 4 }} />}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3 }}>{n.message}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>{new Date(n.createdAt).toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
