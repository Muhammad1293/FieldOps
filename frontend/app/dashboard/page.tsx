'use client';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth';
import api from '@/lib/api';
import { StatusBadge, PriorityBadge } from '@/components/StatusBadge';
import Link from 'next/link';
import toast from 'react-hot-toast';

function StatCard({ label, value, sub, color = '#6366f1' }: any) {
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '20px 24px' }}>
      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 32, fontWeight: 700, color }}>{value ?? '—'}</div>
      {sub && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function JobRow({ job }: any) {
  return (
    <Link href={`/jobs/${job._id}`} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 0', borderBottom: '1px solid var(--border)', textDecoration: 'none', color: 'inherit' }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 14, fontWeight: 500 }}>{job.title}</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{job.client?.companyName || job.client?.name}</div>
      </div>
      <PriorityBadge priority={job.priority} />
      <StatusBadge status={job.status} />
    </Link>
  );
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const endpoint = `/dashboard/${user.role}`;
    api.get(endpoint)
      .then(r => setData(r.data.stats))
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) return <div style={{ padding: 40, color: 'var(--text-muted)' }}>Loading dashboard...</div>;

  const s = data || {};

  // Admin dashboard
  if (user?.role === 'admin') {
    const byStatus = s.jobsByStatus || {};
    return (
      <div style={{ padding: '32px 40px', maxWidth: 1100 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>Admin Dashboard</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: 32 }}>Overview of all field operations</p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
          <StatCard label="Total Jobs" value={s.totalJobs} />
          <StatCard label="In Progress" value={byStatus.in_progress || 0} color="#8b5cf6" />
          <StatCard label="Pending" value={byStatus.pending || 0} color="#f59e0b" />
          <StatCard label="Overdue" value={s.overdueJobs || 0} color="#ef4444" sub="Past scheduled date" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          {/* Status breakdown */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 20 }}>Jobs by Status</h3>
            {Object.entries(byStatus).map(([status, count]: any) => (
              <div key={status} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <StatusBadge status={status} />
                <span style={{ fontWeight: 600, fontSize: 15 }}>{count}</span>
              </div>
            ))}
          </div>

          {/* Recent jobs */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 600 }}>Recent Jobs</h3>
              <Link href="/jobs" style={{ fontSize: 13, color: 'var(--accent)', textDecoration: 'none' }}>View all →</Link>
            </div>
            {(s.recentJobs || []).map((job: any) => <JobRow key={job._id} job={job} />)}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginTop: 24 }}>
          <StatCard label="Available Technicians" value={s.availableTechnicians} color="#10b981" />
          <StatCard label="Completed Jobs" value={byStatus.completed || 0} color="#10b981" />
          <StatCard label="Cancelled Jobs" value={byStatus.cancelled || 0} color="#6b7280" />
        </div>
      </div>
    );
  }

  // Technician dashboard
  if (user?.role === 'technician') {
    const byStatus = s.jobsByStatus || {};
    return (
      <div style={{ padding: '32px 40px', maxWidth: 900 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>My Work Queue</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: 32 }}>Welcome back, {user.name}</p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }}>
          <StatCard label="Assigned" value={byStatus.assigned || 0} color="#3b82f6" />
          <StatCard label="In Progress" value={byStatus.in_progress || 0} color="#8b5cf6" />
          <StatCard label="Completed" value={byStatus.completed || 0} color="#10b981" />
        </div>

        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h3 style={{ fontSize: 15, fontWeight: 600 }}>Active Jobs</h3>
            <Link href="/jobs" style={{ fontSize: 13, color: 'var(--accent)', textDecoration: 'none' }}>View all →</Link>
          </div>
          {(s.activeJobs || []).length === 0 ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '32px 0' }}>No active jobs assigned to you</p>
          ) : (
            (s.activeJobs || []).map((job: any) => (
              <Link key={job._id} href={`/jobs/${job._id}`} style={{ display: 'block', padding: '16px', background: 'var(--surface-2)', borderRadius: 8, marginBottom: 10, textDecoration: 'none', color: 'inherit' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{job.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{job.client?.companyName || job.client?.name}</div>
                    {job.scheduledAt && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>📅 {new Date(job.scheduledAt).toLocaleDateString()}</div>}
                  </div>
                  <StatusBadge status={job.status} />
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    );
  }

  // Client dashboard
  const byStatus = s.jobsByStatus || {};
  return (
    <div style={{ padding: '32px 40px', maxWidth: 900 }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>My Service Requests</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: 32 }}>Track your field service jobs</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }}>
        <StatCard label="Total Jobs" value={Object.values(byStatus).reduce((a: any, b: any) => a + b, 0)} />
        <StatCard label="In Progress" value={(byStatus.in_progress || 0) + (byStatus.assigned || 0)} color="#8b5cf6" />
        <StatCard label="Completed" value={byStatus.completed || 0} color="#10b981" />
      </div>

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 600 }}>Recent Jobs</h3>
          <Link href="/jobs/new" style={{ padding: '8px 16px', background: 'var(--accent)', color: '#fff', borderRadius: 8, textDecoration: 'none', fontSize: 13, fontWeight: 600 }}>+ Request Job</Link>
        </div>
        {(s.recentJobs || []).map((job: any) => (
          <Link key={job._id} href={`/jobs/${job._id}`} style={{ display: 'block', padding: '16px', background: 'var(--surface-2)', borderRadius: 8, marginBottom: 10, textDecoration: 'none', color: 'inherit' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{job.title}</div>
                {job.technician && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>🔧 {job.technician.name}</div>}
              </div>
              <StatusBadge status={job.status} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
