'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import api from '@/lib/api';
import { StatusBadge, PriorityBadge } from '@/components/StatusBadge';
import toast from 'react-hot-toast';

const STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ['assigned', 'cancelled'],
  assigned: ['in_progress', 'cancelled'],
  in_progress: ['on_hold', 'completed', 'cancelled'],
  on_hold: ['in_progress', 'cancelled'],
  completed: [],
  cancelled: [],
};

const TECH_TRANSITIONS: Record<string, string[]> = {
  assigned: ['in_progress'],
  in_progress: ['on_hold', 'completed'],
  on_hold: ['in_progress'],
};

export default function JobDetailPage() {
  const { id } = useParams();
  const { user } = useAuthStore();
  const router = useRouter();
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [technicians, setTechnicians] = useState<any[]>([]);
  const [noteText, setNoteText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showAssign, setShowAssign] = useState(false);
  const [selectedTech, setSelectedTech] = useState('');

  const fetchJob = async () => {
    try {
      const { data } = await api.get(`/jobs/${id}`);
      setJob(data.job);
    } catch {
      toast.error('Job not found');
      router.push('/jobs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJob();
    if (user?.role === 'admin') {
      api.get('/users/technicians').then(r => setTechnicians(r.data.technicians)).catch(() => {});
    }
  }, [id, user]);

  const changeStatus = async (status: string) => {
    setSubmitting(true);
    try {
      await api.patch(`/jobs/${id}`, { status });
      toast.success(`Status updated to ${status.replace('_', ' ')}`);
      fetchJob();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setSubmitting(false);
    }
  };

  const assignTechnician = async () => {
    setSubmitting(true);
    try {
      await api.patch(`/jobs/${id}`, { technicianId: selectedTech || null });
      toast.success(selectedTech ? 'Technician assigned!' : 'Technician unassigned');
      setShowAssign(false);
      fetchJob();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to assign');
    } finally {
      setSubmitting(false);
    }
  };

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSubmitting(true);
    try {
      await api.post(`/jobs/${id}/notes`, { content: noteText });
      toast.success('Note added');
      setNoteText('');
      fetchJob();
    } catch {
      toast.error('Failed to add note');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div style={{ padding: 40, color: 'var(--text-muted)' }}>Loading...</div>;
  if (!job) return null;

  const transitions = user?.role === 'admin' ? STATUS_TRANSITIONS[job.status] || [] : TECH_TRANSITIONS[job.status] || [];
  const inputStyle = { padding: '10px 14px', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', fontSize: 14 };

  return (
    <div style={{ padding: '32px 40px', maxWidth: 900 }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <button onClick={() => router.push('/jobs')} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 13, marginBottom: 16, padding: 0 }}>← Back to Jobs</button>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>{job.title}</h1>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <StatusBadge status={job.status} />
              <PriorityBadge priority={job.priority} />
              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>#{job._id.slice(-6).toUpperCase()}</span>
            </div>
          </div>
          {/* Status actions */}
          {transitions.length > 0 && (
            <div style={{ display: 'flex', gap: 8 }}>
              {transitions.map(s => (
                <button key={s} disabled={submitting} onClick={() => changeStatus(s)}
                  style={{ padding: '8px 16px', background: s === 'completed' ? '#10b98122' : s === 'cancelled' ? '#ef444422' : 'var(--accent-soft)', border: `1px solid ${s === 'completed' ? '#10b981' : s === 'cancelled' ? '#ef4444' : 'var(--accent)'}`, borderRadius: 8, color: s === 'completed' ? '#10b981' : s === 'cancelled' ? '#ef4444' : 'var(--accent)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                  {s.replace('_', ' ')}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 24 }}>
        {/* Main */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Description */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24 }}>
            <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Description</h3>
            <p style={{ fontSize: 14, lineHeight: 1.7 }}>{job.description}</p>
          </div>

          {/* Location */}
          {job.location?.address && (
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24 }}>
              <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Location</h3>
              <p style={{ fontSize: 14 }}>📍 {job.location.address}{job.location.city ? `, ${job.location.city}` : ''}</p>
              {job.location.notes && <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>ℹ️ {job.location.notes}</p>}
            </div>
          )}

          {/* Notes */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24 }}>
            <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 16 }}>Notes ({job.notes?.length || 0})</h3>
            {(job.notes || []).map((note: any) => (
              <div key={note._id} style={{ padding: '14px', background: 'var(--surface-2)', borderRadius: 8, marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)' }}>{note.author?.name} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({note.authorRole})</span></span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{new Date(note.createdAt).toLocaleString()}</span>
                </div>
                <p style={{ fontSize: 14, lineHeight: 1.6 }}>{note.content}</p>
              </div>
            ))}
            {job.status !== 'completed' && job.status !== 'cancelled' && (
              <form onSubmit={addNote} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <input value={noteText} onChange={e => setNoteText(e.target.value)} placeholder="Add a note..." style={{ ...inputStyle, flex: 1 }} />
                <button type="submit" disabled={submitting || !noteText.trim()}
                  style={{ padding: '10px 16px', background: 'var(--accent)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  Add Note
                </button>
              </form>
            )}
          </div>

          {/* Activity log */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24 }}>
            <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 16 }}>Activity Timeline</h3>
            {[...(job.activityLog || [])].reverse().map((a: any, i: number) => (
              <div key={i} style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
                <div style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--accent)', marginTop: 5, flexShrink: 0 }} />
                <div>
                  <span style={{ fontSize: 13 }}>{a.action}</span>
                  {a.oldValue && a.newValue && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}> ({a.oldValue} → {a.newValue})</span>}
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    {a.performedBy?.name && <span>{a.performedBy.name} · </span>}
                    {new Date(a.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Client info */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <h3 style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Client</h3>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{job.client?.companyName || job.client?.name}</div>
            {job.client?.companyName && <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{job.client?.name}</div>}
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{job.client?.email}</div>
            {job.client?.phone && <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>📞 {job.client?.phone}</div>}
          </div>

          {/* Technician */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <h3 style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Technician</h3>
            {job.technician ? (
              <>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{job.technician.name}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{job.technician.email}</div>
                {job.technician.skills?.length > 0 && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>{job.technician.skills.join(', ')}</div>}
              </>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Not yet assigned</div>
            )}
            {user?.role === 'admin' && job.status !== 'completed' && job.status !== 'cancelled' && (
              <>
                {showAssign ? (
                  <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <select value={selectedTech} onChange={e => setSelectedTech(e.target.value)} style={{ ...inputStyle, width: '100%', fontSize: 13 }}>
                      <option value="">Unassign</option>
                      {technicians.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
                    </select>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={assignTechnician} disabled={submitting} style={{ flex: 1, padding: '7px', background: 'var(--accent)', border: 'none', borderRadius: 6, color: '#fff', fontSize: 12, cursor: 'pointer' }}>Save</button>
                      <button onClick={() => setShowAssign(false)} style={{ flex: 1, padding: '7px', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer' }}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => { setShowAssign(true); setSelectedTech(job.technician?._id || ''); }}
                    style={{ marginTop: 10, width: '100%', padding: '8px', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer' }}>
                    {job.technician ? '🔄 Reassign' : '+ Assign Technician'}
                  </button>
                )}
              </>
            )}
          </div>

          {/* Dates */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
            <h3 style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Dates</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 13 }}><span style={{ color: 'var(--text-muted)' }}>Created:</span> {new Date(job.createdAt).toLocaleDateString()}</div>
              {job.scheduledAt && <div style={{ fontSize: 13 }}><span style={{ color: 'var(--text-muted)' }}>Scheduled:</span> {new Date(job.scheduledAt).toLocaleString()}</div>}
              {job.completedAt && <div style={{ fontSize: 13, color: '#10b981' }}><span style={{ color: 'var(--text-muted)' }}>Completed:</span> {new Date(job.completedAt).toLocaleString()}</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
