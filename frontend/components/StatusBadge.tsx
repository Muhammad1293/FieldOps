const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
  pending:     { label: 'Pending',     color: '#f59e0b', bg: 'rgba(245,158,11,0.15)' },
  assigned:    { label: 'Assigned',    color: '#3b82f6', bg: 'rgba(59,130,246,0.15)' },
  in_progress: { label: 'In Progress', color: '#8b5cf6', bg: 'rgba(139,92,246,0.15)' },
  on_hold:     { label: 'On Hold',     color: '#f97316', bg: 'rgba(249,115,22,0.15)' },
  completed:   { label: 'Completed',   color: '#10b981', bg: 'rgba(16,185,129,0.15)' },
  cancelled:   { label: 'Cancelled',   color: '#6b7280', bg: 'rgba(107,114,128,0.15)' },
};

const priorityConfig: Record<string, { label: string; color: string }> = {
  low:    { label: 'Low',    color: '#6b7280' },
  medium: { label: 'Medium', color: '#3b82f6' },
  high:   { label: 'High',   color: '#f59e0b' },
  urgent: { label: 'Urgent', color: '#ef4444' },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = statusConfig[status] || { label: status, color: '#888', bg: '#222' };
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 6, background: cfg.bg, color: cfg.color, fontSize: 12, fontWeight: 600 }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: cfg.color }} />
      {cfg.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const cfg = priorityConfig[priority] || { label: priority, color: '#888' };
  return (
    <span style={{ color: cfg.color, fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
      {cfg.label}
    </span>
  );
}
