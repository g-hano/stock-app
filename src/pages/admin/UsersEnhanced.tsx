import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Layout from '../../components/Layout';
import { adminAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useAuth } from '../../contexts/AuthContext';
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

interface NewUserForm {
  username: string;
  password: string;
  role: string;
  permissions: number[];
}

interface PasswordChangeForm {
  new_password: string;
  confirm_password: string;
}

const AdminUsersEnhanced: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);
  const [passwordChangeUser, setPasswordChangeUser] = useState<User | null>(null);
  const { user: currentUser } = useAuth();
  
  const { register: registerUser, handleSubmit: handleSubmitUser, formState: { errors: userErrors }, reset: resetUser, watch } = useForm<NewUserForm>({
    defaultValues: {
      role: 'user'
    }
  });
  const { register: registerPassword, handleSubmit: handleSubmitPassword, formState: { errors: passwordErrors }, reset: resetPassword } = useForm<PasswordChangeForm>();
  
  const watchRole = watch('role', 'user');

  useEffect(() => {
    fetchUsers();
    fetchPermissions();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await adminAPI.getUsers();
      setUsers(response.data);
      toast.success('Users loaded');
    } catch (error) {
      console.error('Failed to fetch users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const fetchPermissions = async () => {
    try {
      const response = await adminAPI.getPermissions();
      setPermissions(response.data);
    } catch (error) {
      console.error('Failed to fetch permissions:', error);
      setPermissions([]); // Set empty array on error to prevent undefined
    }
  };

  const onSubmitUser = async (data: NewUserForm) => {
    try {
      await adminAPI.createUser({
        username: data.username,
        password: data.password,
        role: data.role,
        permission_ids: data.role === 'user' ? selectedPermissions : []
      });
      toast.success('User created successfully!');
      resetUser();
      setSelectedPermissions([]);
      setShowAddForm(false);
      fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to create user');
    }
  };

  const onSubmitPassword = async (data: PasswordChangeForm) => {
    if (!passwordChangeUser) return;

    if (data.new_password !== data.confirm_password) {
      toast.error('Passwords do not match');
      return;
    }

    try {
      await adminAPI.changePassword(passwordChangeUser.user_id, data.new_password);
      toast.success(`Password changed for ${passwordChangeUser.username}`);
      resetPassword();
      setPasswordChangeUser(null);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to change password');
    }
  };

  const handleDeleteUser = async (userId: number, username: string) => {
    if (!window.confirm(`Are you sure you want to delete user "${username}"?`)) return;

    try {
      await adminAPI.deleteUser(userId);
      toast.success('User deleted successfully');
      fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to delete user');
    }
  };

  const handlePermissionToggle = (permId: number) => {
    if (selectedPermissions.includes(permId)) {
      setSelectedPermissions(selectedPermissions.filter(p => p !== permId));
    } else {
      setSelectedPermissions([...selectedPermissions, permId]);
    }
  };

  const isSuperAdmin = currentUser?.role === 'super_admin';

  if (loading) {
    return <Layout><div className="loading">Loading...</div></Layout>;
  }

  return (
    <Layout>
      <div className="admin-container">
        <h1>User Management</h1>

        <div className="actions">
          <button 
            onClick={() => setShowAddForm(!showAddForm)} 
            className="btn btn-primary"
          >
            {showAddForm ? 'Cancel' : 'Add New User'}
          </button>
        </div>

        {showAddForm && (
          <div className="form-card">
            <h2>Add New User</h2>
            <form onSubmit={handleSubmitUser(onSubmitUser)}>
              <div className="form-group">
                <label>Username *</label>
                <input
                  type="text"
                  {...registerUser('username', { 
                    required: 'Username is required',
                    minLength: { value: 3, message: 'Username must be at least 3 characters' }
                  })}
                  className={userErrors.username ? 'error' : ''}
                />
                {userErrors.username && <span className="error-message">{userErrors.username.message}</span>}
              </div>
              
              <div className="form-group">
                <label>Password *</label>
                <input
                  type="password"
                  {...registerUser('password', { 
                    required: 'Password is required',
                    minLength: { value: 3, message: 'Password must be at least 3 characters' }
                  })}
                  className={userErrors.password ? 'error' : ''}
                />
                {userErrors.password && <span className="error-message">{userErrors.password.message}</span>}
              </div>
              
              <div className="form-group">
                <label>Role *</label>
                <select
                  {...registerUser('role', { required: 'Role is required' })}
                  className={userErrors.role ? 'error' : ''}
                  defaultValue="user"
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                  {isSuperAdmin && <option value="super_admin">Super Admin</option>}
                </select>
                {userErrors.role && <span className="error-message">{userErrors.role.message}</span>}
              </div>

              {(!watchRole || watchRole === 'user') && (
                <div className="form-group">
                  <label>Permissions</label>
                  <div className="permissions-list">
                    {permissions.map((perm) => (
                      <label key={perm.permission_id} className="permission-item-compact">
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
                  <small>Leave empty to use default permissions</small>
                </div>
              )}

              {watchRole !== 'user' && (
                <div className="info-box">
                  <p>ℹ️ Admin and Super Admin users automatically get all permissions</p>
                </div>
              )}

              <button type="submit" className="btn btn-primary">Create User</button>
            </form>
          </div>
        )}

        <div className="section">
          <h2>Existing Users</h2>
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Username</th>
                <th>Role</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.user_id}>
                  <td>{user.user_id}</td>
                  <td>{user.username}</td>
                  <td>
                    <span className={`badge badge-${user.role.replace('_', '-')}`}>
                      {user.role.replace('_', ' ').toUpperCase()}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      {(user.role !== 'super_admin' || isSuperAdmin) && user.user_id !== currentUser?.user_id && (
                        <>
                          <button
                            onClick={() => setPasswordChangeUser(user)}
                            className="btn btn-secondary btn-sm"
                          >
                            Change Password
                          </button>
                          {user.role !== 'super_admin' && (
                            <button
                              onClick={() => handleDeleteUser(user.user_id, user.username)}
                              className="btn btn-danger btn-sm"
                            >
                              Delete
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Password Change Modal */}
        {passwordChangeUser && (
          <div className="modal-overlay" onClick={() => setPasswordChangeUser(null)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Change Password for {passwordChangeUser.username}</h2>
              <form onSubmit={handleSubmitPassword(onSubmitPassword)}>
                <div className="form-group">
                  <label>New Password *</label>
                  <input
                    type="password"
                    {...registerPassword('new_password', { 
                      required: 'Password is required',
                      minLength: { value: 3, message: 'Password must be at least 3 characters' }
                    })}
                    className={passwordErrors.new_password ? 'error' : ''}
                  />
                  {passwordErrors.new_password && <span className="error-message">{passwordErrors.new_password.message}</span>}
                </div>

                <div className="form-group">
                  <label>Confirm Password *</label>
                  <input
                    type="password"
                    {...registerPassword('confirm_password', { 
                      required: 'Please confirm password'
                    })}
                    className={passwordErrors.confirm_password ? 'error' : ''}
                  />
                  {passwordErrors.confirm_password && <span className="error-message">{passwordErrors.confirm_password.message}</span>}
                </div>

                <div className="modal-actions">
                  <button type="submit" className="btn btn-primary">Change Password</button>
                  <button type="button" onClick={() => setPasswordChangeUser(null)} className="btn btn-secondary">Cancel</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default AdminUsersEnhanced;

