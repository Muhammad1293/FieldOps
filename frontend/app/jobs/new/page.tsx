'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import api from '@/lib/api';
import toast from 'react-hot-toast';

export default function NewJobPage() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [clients, setClients] = useState<any[]>([]);
  const [technicians, setTechnicians] = useState<any[]>([]);
  const [form, setForm] = useState({
    title: '', description: '', priority: 'medium',
    scheduledAt: '', clientId: '', technicianId: '',
    locationAddress: '', locationCity: '', locationNotes: '',
  });

  useEffect(() => {
    if (user?.role === 'admin') {
      api.get('/users?role=client').then(r => setClients(r.data.users)).catch(() => {});
      api.get('/users/technicians').then(r => setTechnicians(r.data.technicians)).catch(() => {});
    }
  }, [user]);

  const set = (k: string) => (e: any) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload: any = {
        title: form.title,
        description: form.description,
        priority: form.priority,
        scheduledAt: form.scheduledAt || undefined,
        location: { address: form.locationAddress, city: form.locationCity, notes: form.locationNotes },
      };
      if (user?.role === 'admin') {
        if (!form.clientId) { toast.error('Please select a client'); setLoading(false); return; }
        payload.clientId = form.clientId;
        if (form.technicianId) payload.technicianId = form.technicianId;
      }
      const { data } = await api.post('/jobs', payload);
      toast.success('Job created successfully!');
      router.push(`/jobs/${data.job._id}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create job');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = { width: '100%', padding: '10px 14px', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', fontSize: 14 };
  const labelStyle = { display: 'block', fontSize: 13, color: 'var(--text-muted)', marginBottom: 6, fontWeight: 500 };

  return (
    <div style={{ padding: '32px 40px', maxWidth: 700 }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>{user?.role === 'client' ? 'Request a Service' : 'Create New Job'}</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: 4, fontSize: 14 }}>Fill in the details below</p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Job Details</h3>

          <div>
            <label style={labelStyle}>Title *</label>
            <input required value={form.title} onChange={set('title')} style={inputStyle} placeholder="e.g. HVAC System Inspection" />
          </div>
          <div>
            <label style={labelStyle}>Description *</label>
            <textarea required value={form.description} onChange={set('description')} rows={4} style={{ ...inputStyle, resize: 'vertical' }} placeholder="Describe the work needed..." />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={labelStyle}>Priority</label>
              <select value={form.priority} onChange={set('priority')} style={inputStyle}>
                {['low', 'medium', 'high', 'urgent'].map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Scheduled Date/Time</label>
              <input type="datetime-local" value={form.scheduledAt} onChange={set('scheduledAt')} style={inputStyle} />
            </div>
          </div>
        </div>

        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Location</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={labelStyle}>Address</label>
              <input value={form.locationAddress} onChange={set('locationAddress')} style={inputStyle} placeholder="123 Main St" />
            </div>
            <div>
              <label style={labelStyle}>City</label>
              <input value={form.locationCity} onChange={set('locationCity')} style={inputStyle} placeholder="New York" />
            </div>
          </div>
          <div>
            <label style={labelStyle}>Access Notes</label>
            <input value={form.locationNotes} onChange={set('locationNotes')} style={inputStyle} placeholder="e.g. Ring bell at gate B" />
          </div>
        </div>

        {user?.role === 'admin' && (
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Assignment</h3>
            <div>
              <label style={labelStyle}>Client *</label>
              <select value={form.clientId} onChange={set('clientId')} style={inputStyle} required>
                <option value="">Select a client...</option>
                {clients.map(c => <option key={c._id} value={c._id}>{c.companyName || c.name} — {c.email}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Assign Technician (optional)</label>
              <select value={form.technicianId} onChange={set('technicianId')} style={inputStyle}>
                <option value="">Leave unassigned</option>
                {technicians.map(t => <option key={t._id} value={t._id}>{t.name} — {t.skills?.join(', ') || 'No skills listed'}</option>)}
              </select>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 12 }}>
          <button type="button" onClick={() => router.back()}
            style={{ flex: 1, padding: '12px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-muted)', fontSize: 14, cursor: 'pointer' }}>
            Cancel
          </button>
          <button type="submit" disabled={loading}
            style={{ flex: 2, padding: '12px', background: loading ? '#4f46e5aa' : 'var(--accent)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 14, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer' }}>
            {loading ? 'Creating...' : user?.role === 'client' ? 'Submit Request' : 'Create Job'}
          </button>
        </div>
      </form>
    </div>
  );
}
