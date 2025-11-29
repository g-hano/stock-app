import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Layout from '../../components/Layout';
import { adminAPI } from '../../services/api';
import { toast } from 'react-toastify';
import '../../styles/admin.css';

interface Setting {
  setting_id: number;
  key: string;
  value: string;
  description: string;
  updated_at: string;
}

interface SettingFormData {
  value: string;
}

const AdminSettings: React.FC = () => {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSetting, setEditingSetting] = useState<Setting | null>(null);
  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<SettingFormData>();

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const response = await adminAPI.getSettings();
      setSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch settings:', error);
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (setting: Setting) => {
    setEditingSetting(setting);
    setValue('value', setting.value);
  };

  const onSubmit = async (data: SettingFormData) => {
    if (!editingSetting) return;

    try {
      await adminAPI.updateSetting(editingSetting.key, data.value);
      toast.success('Setting updated successfully!');
      setEditingSetting(null);
      reset();
      fetchSettings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update setting');
    }
  };

  const handleCancel = () => {
    setEditingSetting(null);
    reset();
  };

  if (loading) {
    return <Layout><div className="loading">Loading...</div></Layout>;
  }

  return (
    <Layout>
      <div className="admin-container">
        <h1>System Settings</h1>

        <div className="section">
          <table className="data-table">
            <thead>
              <tr>
                <th>Setting</th>
                <th>Value</th>
                <th>Description</th>
                <th>Last Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {settings.map((setting) => (
                <tr key={setting.setting_id}>
                  <td><strong>{setting.key.replace(/_/g, ' ').toUpperCase()}</strong></td>
                  <td>
                    {editingSetting?.setting_id === setting.setting_id ? (
                      <form onSubmit={handleSubmit(onSubmit)} className="inline-form">
                        <input
                          type="number"
                          {...register('value', { 
                            required: 'Value is required',
                            min: { value: 1, message: 'Value must be at least 1' }
                          })}
                          className={errors.value ? 'error' : ''}
                          style={{ width: '100px' }}
                        />
                        {errors.value && <span className="error-message">{errors.value.message}</span>}
                      </form>
                    ) : (
                      <span className="setting-value">{setting.value}</span>
                    )}
                  </td>
                  <td>{setting.description}</td>
                  <td>{new Date(setting.updated_at).toLocaleString()}</td>
                  <td>
                    {editingSetting?.setting_id === setting.setting_id ? (
                      <div className="action-buttons">
                        <button
                          onClick={handleSubmit(onSubmit)}
                          className="btn btn-primary btn-sm"
                        >
                          Save
                        </button>
                        <button
                          onClick={handleCancel}
                          className="btn btn-secondary btn-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleEdit(setting)}
                        className="btn btn-secondary btn-sm"
                      >
                        Edit
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {settings.length === 0 && (
            <div className="empty-state">
              <p>No settings found.</p>
            </div>
          )}
        </div>

        <div className="info-box">
          <h3>ℹ️ About Settings</h3>
          <p><strong>Low Stock Threshold:</strong> The system will send Telegram notifications when product quantity falls below this number.</p>
        </div>
      </div>
    </Layout>
  );
};

export default AdminSettings;





