interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
}

export const StatCard = ({ label, value, hint }: StatCardProps) => (
  <article className="stat-card">
    <p className="muted text-sm">{label}</p>
    <h3>{value}</h3>
    {hint && <small className="muted">{hint}</small>}
  </article>
);

