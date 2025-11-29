import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { salesAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import '../../styles/sales.css';

interface Sale {
  sale_id: number;
  product_name: string;
  quantity_sold: number;
  profit: number;
  date: string;
}

const SalesHistory: React.FC = () => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const { hasPermission } = useAuth();
  const showFinancial = hasPermission('view_financial_data');

  useEffect(() => {
    fetchSalesHistory();
  }, []);

  const fetchSalesHistory = async () => {
    try {
      const response = await salesAPI.getHistory();
      // Convert string values to numbers
      const sales = response.data.map((sale: any) => ({
        ...sale,
        profit: parseFloat(sale.profit) || 0,
        quantity_sold: parseInt(sale.quantity_sold) || 0
      }));
      setSales(sales);
    } catch (error) {
      console.error('Failed to fetch sales history:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalProfit = sales.reduce((sum, sale) => sum + sale.profit, 0);
  const totalQuantity = sales.reduce((sum, sale) => sum + sale.quantity_sold, 0);

  if (loading) {
    return <Layout><div className="loading">Loading...</div></Layout>;
  }

  return (
    <Layout>
      <div className="page-container">
        <h1>Sales History</h1>

        {showFinancial && (
          <div className="stats-summary">
            <div className="stat-item">
              <span className="label">Total Sales:</span>
              <span className="value">{totalQuantity} units</span>
            </div>
            <div className="stat-item">
              <span className="label">Total Profit:</span>
              <span className="value success">${(totalProfit || 0).toFixed(2)}</span>
            </div>
          </div>
        )}

        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Product</th>
              <th>Quantity</th>
              {showFinancial && <th>Profit</th>}
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((sale) => (
              <tr key={sale.sale_id}>
                <td>{sale.sale_id}</td>
                <td>{sale.product_name}</td>
                <td>{sale.quantity_sold}</td>
                {showFinancial && <td className="text-success">${(sale.profit || 0).toFixed(2)}</td>}
                <td>{new Date(sale.date).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {sales.length === 0 && (
          <div className="empty-state">
            <p>No sales recorded yet.</p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default SalesHistory;

