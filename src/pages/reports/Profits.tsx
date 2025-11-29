import React, { useEffect, useState, useRef } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import Layout from '../../components/Layout';
import { reportsAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { generateProfitsPDF } from '../../utils/pdfGenerator';
import { toast } from 'react-toastify';
import '../../styles/reports.css';

interface MonthlyData {
  month: string;
  profit: number;
}

interface TopProduct {
  name: string;
  total_sold: number;
  total_profit: number;
}

const ProfitsReport: React.FC = () => {
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);
  const { hasPermission } = useAuth();
  const canExport = hasPermission('export_reports');
  const chartsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchProfitsReport();
  }, []);

  const fetchProfitsReport = async () => {
    try {
      const response = await reportsAPI.getProfitsReport();
      
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthlyDataFormatted = months.map((month, index) => ({
        month,
        profit: parseFloat(response.data.profits[index]) || 0,
      }));
      
      // Convert string values to numbers for top products
      const topProducts = (response.data.top_products || []).map((product: any) => ({
        ...product,
        total_sold: parseInt(product.total_sold),
        total_profit: parseFloat(product.total_profit)
      }));
      
      setMonthlyData(monthlyDataFormatted);
      setTopProducts(topProducts);
      setCurrentYear(response.data.year);
    } catch (error) {
      console.error('Failed to fetch profits report:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      toast.info('Generating PDF...');
      await generateProfitsPDF(monthlyData, topProducts, currentYear, chartsRef.current || undefined);
      toast.success('PDF exported successfully!');
    } catch (error) {
      console.error('Failed to export PDF:', error);
      toast.error('Failed to generate PDF');
    }
  };

  const totalProfit = monthlyData.reduce((sum, item) => sum + item.profit, 0);
  const avgMonthlyProfit = totalProfit / 12;

  if (loading) {
    return <Layout><div className="loading">Loading...</div></Layout>;
  }

  return (
    <Layout>
      <div className="page-container">
        <h1>Profit Report - {currentYear}</h1>

        <div className="report-controls">
          {canExport && (
            <button onClick={handleExportPDF} className="btn btn-primary">
              Export to PDF
            </button>
          )}
        </div>

        <div className="stats-summary">
          <div className="stat-item">
            <span className="label">Total Profit ({currentYear}):</span>
            <span className="value success">${totalProfit.toFixed(2)}</span>
          </div>
          <div className="stat-item">
            <span className="label">Average Monthly Profit:</span>
            <span className="value">${avgMonthlyProfit.toFixed(2)}</span>
          </div>
        </div>

        <div className="charts-container" ref={chartsRef}>
          <div className="chart-section full-width">
            <h2>Monthly Profit Trend</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="profit" 
                  stroke="#8884d8" 
                  strokeWidth={3}
                  name="Profit ($)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {topProducts.length > 0 && (
            <div className="chart-section full-width">
              <h2>Top Profitable Products</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={topProducts}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="total_profit" fill="#82ca9d" name="Profit ($)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="data-section">
          <h2>Monthly Breakdown</h2>
          <table className="data-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Profit</th>
              </tr>
            </thead>
            <tbody>
              {monthlyData.map((item, index) => (
                <tr key={index}>
                  <td>{item.month}</td>
                  <td className="text-success">${item.profit.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="total-row">
                <td><strong>TOTAL</strong></td>
                <td><strong>${totalProfit.toFixed(2)}</strong></td>
              </tr>
            </tfoot>
          </table>
        </div>

        {topProducts.length > 0 && (
          <div className="data-section">
            <h2>Top 10 Profitable Products</h2>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Product</th>
                  <th>Units Sold</th>
                  <th>Total Profit</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.map((product, index) => (
                  <tr key={index}>
                    <td>{index + 1}</td>
                    <td>{product.name}</td>
                    <td>{product.total_sold}</td>
                    <td className="text-success">${product.total_profit.toFixed(2)}</td>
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

export default ProfitsReport;

