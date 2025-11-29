import React, { useEffect, useState, useRef } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import Layout from '../../components/Layout';
import { reportsAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { generateSalesPDF } from '../../utils/pdfGenerator';
import { toast } from 'react-toastify';
import '../../styles/reports.css';

interface SaleData {
  name: string;
  total_sold: number;
  total_profit: number;
  sell_price: number;
  [key: string]: string | number;
}

const SalesReport: React.FC = () => {
  const [salesData, setSalesData] = useState<SaleData[]>([]);
  const [period, setPeriod] = useState('month');
  const [loading, setLoading] = useState(true);
  const { hasPermission } = useAuth();
  const showFinancial = hasPermission('view_financial_data');
  const canExport = hasPermission('export_reports');
  const chartsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchSalesReport();
  }, [period]);

  const fetchSalesReport = async () => {
    setLoading(true);
    try {
      const response = await reportsAPI.getSalesReport(period);
      // Convert string values to numbers
      const salesData = (response.data.sales_data || []).map((item: any) => ({
        ...item,
        total_sold: parseInt(item.total_sold),
        total_profit: parseFloat(item.total_profit),
        sell_price: parseFloat(item.sell_price)
      }));
      setSalesData(salesData);
    } catch (error) {
      console.error('Failed to fetch sales report:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      toast.info('Generating PDF...');
      
      // Prepare data for PDF
      const pdfData = salesData.map(item => ({
        product_name: item.name,
        quantity_sold: item.total_sold,
        sell_price: item.sell_price,
        total_profit: item.total_profit,
        revenue: item.total_sold * item.sell_price,
        margin: ((item.total_profit / (item.total_sold * item.sell_price)) * 100)
      }));

      await generateSalesPDF(pdfData, period, chartsRef.current || undefined);
      toast.success('PDF exported successfully!');
    } catch (error) {
      console.error('Failed to export PDF:', error);
      toast.error('Failed to generate PDF');
    }
  };

  const totalSales = salesData.reduce((sum, item) => sum + item.total_sold, 0);
  const totalProfit = salesData.reduce((sum, item) => sum + item.total_profit, 0);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

  if (loading) {
    return <Layout><div className="loading">Loading...</div></Layout>;
  }

  return (
    <Layout>
      <div className="page-container">
        <h1>Sales Report</h1>

        <div className="report-controls">
          <div className="period-selector">
            <label>Period:</label>
            <select value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="day">Today</option>
              <option value="week">Last 7 Days</option>
              <option value="month">This Month</option>
              <option value="year">This Year</option>
            </select>
          </div>
          
          {canExport && (
            <button onClick={handleExportPDF} className="btn btn-primary">
              Export to PDF
            </button>
          )}
        </div>

        <div className="stats-summary">
          <div className="stat-item">
            <span className="label">Total Units Sold:</span>
            <span className="value">{totalSales}</span>
          </div>
          {showFinancial && (
            <div className="stat-item">
              <span className="label">Total Profit:</span>
              <span className="value success">${totalProfit.toFixed(2)}</span>
            </div>
          )}
        </div>

        {salesData.length > 0 ? (
          <>
            <div className="charts-container" ref={chartsRef}>
              <div className="chart-section">
                <h2>Sales by Product</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={salesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="total_sold" fill="#8884d8" name="Quantity Sold" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {showFinancial && (
                <div className="chart-section">
                  <h2>Profit Distribution</h2>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={salesData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={(props: any) => `${props.name}: $${props.total_profit.toFixed(2)}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="total_profit"
                      >
                        {salesData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="data-section">
              <h2>Sales Details</h2>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Quantity Sold</th>
                    {showFinancial && (
                      <>
                        <th>Total Revenue</th>
                        <th>Total Profit</th>
                        <th>Profit Margin</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {salesData.map((item, index) => {
                    const revenue = item.total_sold * item.sell_price;
                    const profitMargin = (item.total_profit / revenue * 100).toFixed(1);
                    return (
                      <tr key={index}>
                        <td>{item.name}</td>
                        <td>{item.total_sold}</td>
                        {showFinancial && (
                          <>
                            <td>${revenue.toFixed(2)}</td>
                            <td className="text-success">${item.total_profit.toFixed(2)}</td>
                            <td>{profitMargin}%</td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <p>No sales data available for the selected period.</p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default SalesReport;

