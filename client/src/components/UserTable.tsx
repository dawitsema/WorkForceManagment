import { User } from '../types';

interface UserTableProps {
  users: User[];
}

export const UserTable = ({ users }: UserTableProps) => {
  return (
    <div className="card">
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Status</th>
              <th>Security</th>
              <th>Roles</th>
              <th>Last Login</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user._id}>
                <td>
                  <strong>{user.firstName} {user.lastName}</strong>
                  <p className="muted">{user.email}</p>
                </td>
                <td>
                  <span className={user.isActive ? 'pill success' : 'pill'}>{user.isActive ? 'Active' : 'Disabled'}</span>
                  {user.isLocked && <span className="pill warn">Locked</span>}
                </td>
                <td>{user.securityLevel}</td>
                <td>{user.roles?.map((role) => role.name).join(', ') || 'N/A'}</td>
                <td>{user.lastLogin ? new Date(user.lastLogin).toLocaleString() : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

