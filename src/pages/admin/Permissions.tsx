import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { adminAPI } from '../../services/api';
import '../../styles/admin.css';

interface User {
  user_id: number;
  username: string;
  role: string;
}

interface Permission {
  permission_id: number;
  name: string;
  description: string;
}

interface UserPermissions {
  [userId: number]: number[];
}

const AdminPermissions: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [userPermissions, setUserPermissions] = useState<UserPermissions>({});
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<number | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [usersRes, permsRes] = await Promise.all([
        adminAPI.getUsers(),
        adminAPI.getPermissions(),
      ]);
      
      const filteredUsers = usersRes.data.filter((u: User) => u.role === 'user');
      setUsers(filteredUsers);
      setPermissions(permsRes.data);
      
      // Fetch permissions for each user
      const userPermsMap: UserPermissions = {};
      await Promise.all(
        filteredUsers.map(async (user: User) => {
          try {
            const userPermsRes = await adminAPI.getUserPermissions(user.user_id);
            userPermsMap[user.user_id] = userPermsRes.data;
          } catch (err) {
            console.error(`Failed to fetch permissions for user ${user.user_id}:`, err);
            userPermsMap[user.user_id] = [];
          }
        })
      );
      setUserPermissions(userPermsMap);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUserSelect = (userId: number) => {
    setSelectedUser(userId);
    setSelectedPermissions(userPermissions[userId] || []);
    setSuccess('');
  };

  const handlePermissionToggle = (permId: number) => {
    if (selectedPermissions.includes(permId)) {
      setSelectedPermissions(selectedPermissions.filter((p) => p !== permId));
    } else {
      setSelectedPermissions([...selectedPermissions, permId]);
    }
  };

  const handleSavePermissions = async () => {
    if (!selectedUser) return;

    try {
      await adminAPI.updatePermissions(selectedUser, selectedPermissions);
      setSuccess('Permissions updated successfully');
      fetchData();
    } catch (error) {
      console.error('Failed to update permissions:', error);
    }
  };

  if (loading) {
    return <Layout><div className="loading">Loading...</div></Layout>;
  }

  return (
    <Layout>
      <div className="admin-container">
        <h1>Permission Management</h1>

        {success && <div className="alert alert-success">{success}</div>}

        <div className="permissions-grid">
          <div className="users-panel">
            <h2>Users</h2>
            <div className="user-list">
              {users.map((user) => (
                <div
                  key={user.user_id}
                  className={`user-item ${selectedUser === user.user_id ? 'active' : ''}`}
                  onClick={() => handleUserSelect(user.user_id)}
                >
                  <strong>{user.username}</strong>
                  <span className="user-perm-count">
                    {userPermissions[user.user_id]?.length || 0} permissions
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="permissions-panel">
            {selectedUser ? (
              <>
                <h2>
                  Permissions for {users.find((u) => u.user_id === selectedUser)?.username}
                </h2>
                <div className="permissions-list">
                  {permissions.map((perm) => (
                    <label key={perm.permission_id} className="permission-item">
                      <input
                        type="checkbox"
                        checked={selectedPermissions.includes(perm.permission_id)}
                        onChange={() => handlePermissionToggle(perm.permission_id)}
                      />
                      <div>
                        <strong>{perm.name}</strong>
                        <p>{perm.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
                <button onClick={handleSavePermissions} className="btn btn-primary">
                  Save Permissions
                </button>
              </>
            ) : (
              <div className="empty-state">
                <p>Select a user to manage their permissions</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default AdminPermissions;

