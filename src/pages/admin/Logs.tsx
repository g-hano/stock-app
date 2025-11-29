import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { adminAPI } from '../../services/api';
import '../../styles/admin.css';

interface Log {
  log_id: number;
  timestamp: string;
  level: string;
  category: string;
  action: string;
  message: string;
  user_id: number | null;
}

const AdminLogs: React.FC = () => {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchLogs(currentPage);
  }, [currentPage]);

  const fetchLogs = async (page: number) => {
    try {
      const response = await adminAPI.getLogs(page);
      setLogs(response.data || []);
      // Backend doesn't implement pagination yet, so we'll just show all logs
      setTotalPages(1);
    } catch (error) {
      console.error('Failed to fetch logs:', error);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const handleExportLogs = () => {
    // Simple client-side CSV export
    const headers = ['Timestamp', 'Level', 'Category', 'Action', 'Message', 'User ID'];
    const csvData = logs.map(log => [
      new Date(log.timestamp).toLocaleString(),
      log.level,
      log.category,
      log.action,
      `"${log.message.replace(/"/g, '""')}"`, // Escape quotes in message
      log.user_id || 'N/A'
    ]);
    
    const csv = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `logs_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const getLevelClass = (level: string) => {
    switch (level) {
      case 'INFO':
        return 'level-info';
      case 'WARNING':
        return 'level-warning';
      case 'ERROR':
        return 'level-error';
      default:
        return '';
    }
  };

  if (loading) {
    return <Layout><div className="loading">Loading...</div></Layout>;
  }

  return (
    <Layout>
      <div className="admin-container">
        <h1>System Logs</h1>

        <div className="actions">
          <button onClick={handleExportLogs} className="btn btn-primary">
            Export Logs (CSV)
          </button>
        </div>

        <div className="logs-container">
          <table className="data-table logs-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Level</th>
                <th>Category</th>
                <th>Action</th>
                <th>Message</th>
                <th>User ID</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.log_id}>
                  <td className="timestamp">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td>
                    <span className={`badge ${getLevelClass(log.level)}`}>
                      {log.level}
                    </span>
                  </td>
                  <td>{log.category}</td>
                  <td>{log.action}</td>
                  <td className="description">{log.message}</td>
                  <td>{log.user_id || 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pagination">
            <button
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="btn btn-secondary"
            >
              Previous
            </button>
            <span className="page-info">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="btn btn-secondary"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default AdminLogs;

