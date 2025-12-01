import { useMemo } from 'react';
import { Layout } from '../components/Layout';
import { StatCard } from '../components/StatCard';
import { DataState } from '../components/DataState';
import { UserTable } from '../components/UserTable';
import { useProfileQuery, useUsersQuery } from '../hooks/useApiQuery';

export const DashboardPage = () => {
  const profileQuery = useProfileQuery();
  const usersQuery = useUsersQuery(new URLSearchParams({ limit: '5' }));

  const stats = useMemo(() => {
    if (!profileQuery.data?.data) {
      return [];
    }

    const profile = profileQuery.data.data;
    return [
      {
        label: 'Clearance',
        value: profile.securityLevel,
        hint: profile.attributes?.jobTitle ?? 'Security level',
      },
      {
        label: 'Roles',
        value: profile.roles.length,
        hint: profile.roles.map((role) => role.name).join(', ') || 'Standard',
      },
      {
        label: 'Last Login',
        value: profile.lastLogin
          ? new Date(profile.lastLogin).toLocaleString()
          : '—',
        hint: profile.isVerified ? 'Verified account' : 'Pending verification',
      },
    ];
  }, [profileQuery.data]);

  return (
    <Layout>
      <div className="page-head">
        <div>
          <p className="muted text-sm">Overview</p>
          <h2>Security Dashboard</h2>
        </div>
        <span className="pill success">Operational</span>
      </div>

      <div className="grid-3">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <section>
        <div className="section-head">
          <div>
            <p className="muted text-sm">Directory</p>
            <h3>Recent Users</h3>
          </div>
        </div>
        <DataState
          isLoading={usersQuery.isLoading}
          error={usersQuery.error ?? null}
          empty={!usersQuery.data?.data.users.length}
          emptyMessage="No users found"
        >
          <UserTable users={usersQuery.data?.data.users ?? []} />
        </DataState>
      </section>
    </Layout>
  );
};

