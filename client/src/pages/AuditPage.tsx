import { Layout } from '../components/Layout';
import { DataState } from '../components/DataState';
import { useAuditLogsQuery } from '../hooks/useApiQuery';

export const AuditPage = () => {
  const { data, error, isLoading } = useAuditLogsQuery();

  return (
    <Layout>
      <div className="page-head">
        <div>
          <p className="muted text-sm">Compliance</p>
          <h2>Audit Trail</h2>
        </div>
        <span className="pill">Immutable</span>
      </div>

      <DataState isLoading={isLoading} error={error ?? null} empty={!data?.data.length}>
        <div className="card">
          <div className="timeline">
            {data?.data.map((entry) => (
              <article key={entry._id} className="timeline__item">
                <header>
                  <strong>{entry.action}</strong>
                  <span className="muted">{new Date(entry.createdAt).toLocaleString()}</span>
                </header>
                <p className="muted text-sm">
                  {entry.username ? `${entry.username} • ` : ''}
                  {entry.status} ({entry.statusCode ?? '—'})
                </p>
                {entry.isSuspicious && <span className="pill warn">Suspicious</span>}
              </article>
            ))}
          </div>
        </div>
      </DataState>
    </Layout>
  );
};

