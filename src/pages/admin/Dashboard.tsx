import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { adminAPI } from '../../services/api';
import '../../styles/dashboard.css';

interface DashboardStats {
  total_users: number;
  total_products: number;
  low_stock_products: Array<{
    product_id: number;
    name: string;
    quantity: number;
  }>;
  recent_sales: Array<{
    sale_id: number;
    product_name: string;
    quantity_sold: number;
    profit: number;
    date: string;
  }>;
}

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const response = await adminAPI.getDashboardStats();
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <Layout><div className="loading">Loading...</div></Layout>;
  }

  return (
    <Layout>
      <div className="dashboard-container">
        <h1>Admin Dashboard</h1>
        
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Users</h3>
            <p className="stat-value">{stats?.total_users || 0}</p>
          </div>
          <div className="stat-card">
            <h3>Total Products</h3>
            <p className="stat-value">{stats?.total_products || 0}</p>
          </div>
          <div className="stat-card">
            <h3>Low Stock Items</h3>
            <p className="stat-value warning">{stats?.low_stock_products?.length || 0}</p>
          </div>
        </div>

        {stats?.low_stock_products && stats.low_stock_products.length > 0 && (
          <div className="section">
            <h2>⚠️ Low Stock Products</h2>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Quantity</th>
                </tr>
              </thead>
              <tbody>
                {stats.low_stock_products.map((product) => (
                  <tr key={product.product_id}>
                    <td>{product.name}</td>
                    <td className="text-warning">{product.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {stats?.recent_sales && stats.recent_sales.length > 0 && (
          <div className="section">
            <h2>Recent Sales</h2>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Profit</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_sales.map((sale) => (
                  <tr key={sale.sale_id}>
                    <td>{sale.product_name}</td>
                    <td>{sale.quantity_sold}</td>
                    <td>${sale.profit.toFixed(2)}</td>
                    <td>{new Date(sale.date).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default AdminDashboard;

