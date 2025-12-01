import { Layout } from '../components/Layout';
import { DataState } from '../components/DataState';
import { useProfileQuery } from '../hooks/useApiQuery';

export const ProfilePage = () => {
  const { data, isLoading, error } = useProfileQuery();
  const profile = data?.data;

  return (
    <Layout>
      <div className="page-head">
        <div>
          <p className="muted text-sm">Account</p>
          <h2>Profile & Attributes</h2>
        </div>
        <span className="pill">{profile?.securityLevel ?? '—'}</span>
      </div>

      <DataState isLoading={isLoading} error={error ?? null} empty={!profile}>
        {profile && (
          <div className="grid-2">
            <div className="card">
              <h3>Identity</h3>
              <dl>
                <div>
                  <dt>Full name</dt>
                  <dd>{profile.firstName} {profile.lastName}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{profile.email}</dd>
                </div>
                <div>
                  <dt>Username</dt>
                  <dd>{profile.username}</dd>
                </div>
                <div>
                  <dt>Roles</dt>
                  <dd>{profile.roles.map((role) => role.name).join(', ') || 'Standard'}</dd>
                </div>
              </dl>
            </div>
            <div className="card">
              <h3>Attributes</h3>
              <dl>
                <div>
                  <dt>Department</dt>
                  <dd>{profile.attributes?.department ?? '—'}</dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>{profile.attributes?.location ?? '—'}</dd>
                </div>
                <div>
                  <dt>Job title</dt>
                  <dd>{profile.attributes?.jobTitle ?? '—'}</dd>
                </div>
                <div>
                  <dt>Clearance</dt>
                  <dd>{profile.attributes?.clearanceLevel ?? '—'}</dd>
                </div>
              </dl>
            </div>
          </div>
        )}
      </DataState>
    </Layout>
  );
};

