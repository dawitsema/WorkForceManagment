import { FormEvent, useMemo, useState } from 'react';
import { Layout } from '../components/Layout';
import { DataState } from '../components/DataState';
import { UserTable } from '../components/UserTable';
import { useUsersQuery } from '../hooks/useApiQuery';

export const UsersPage = () => {
  const [search, setSearch] = useState('');
  const [isActive, setIsActive] = useState<'all' | 'true' | 'false'>('all');

  const params = useMemo(() => {
    const urlParams = new URLSearchParams({ limit: '25' });
    if (search) urlParams.set('search', search);
    if (isActive !== 'all') urlParams.set('isActive', isActive);
    return urlParams;
  }, [search, isActive]);

  const query = useUsersQuery(params);

  const handleFilter = (event: FormEvent) => {
    event.preventDefault();
  };

  return (
    <Layout>
      <div className="page-head">
        <div>
          <p className="muted text-sm">Directory</p>
          <h2>User Management</h2>
        </div>
        <span className="pill">{query.data?.data.pagination.total ?? 0} users</span>
      </div>

      <form className="filters" onSubmit={handleFilter}>
        <label>
          <span>Search</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, email, username…"
          />
        </label>
        <label>
          <span>Status</span>
          <select value={isActive} onChange={(event) => setIsActive(event.target.value as typeof isActive)}>
            <option value="all">All</option>
            <option value="true">Active</option>
            <option value="false">Disabled</option>
          </select>
        </label>
      </form>

      <DataState
        isLoading={query.isLoading}
        error={query.error ?? null}
        empty={!query.data?.data.users.length}
      >
        <UserTable users={query.data?.data.users ?? []} />
      </DataState>
    </Layout>
  );
};

