import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { salesAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import SearchFilter from '../../components/SearchFilter';
import Pagination from '../../components/Pagination';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { toast } from 'react-toastify';
import '../../styles/sales.css';

interface Sale {
  sale_id: number;
  product_name: string;
  quantity_sold: number;
  profit: number;
  date: string;
}

const ITEMS_PER_PAGE = 15;

const SalesHistoryEnhanced: React.FC = () => {
  const [allSales, setAllSales] = useState<Sale[]>([]);
  const [filteredSales, setFilteredSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<any>({});
  const { hasPermission } = useAuth();
  const showFinancial = hasPermission('view_financial_data');

  useEffect(() => {
    fetchSalesHistory();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchTerm, filters, allSales]);

  const fetchSalesHistory = async () => {
    setLoading(true);
    try {
      const response = await salesAPI.getHistory();
      // Convert string values to numbers
      const sales = response.data.map((sale: any) => ({
        ...sale,
        profit: parseFloat(sale.profit) || 0,
        quantity_sold: parseInt(sale.quantity_sold) || 0
      }));
      setAllSales(sales);
      toast.success('Sales history loaded');
    } catch (error) {
      console.error('Failed to fetch sales history:', error);
      toast.error('Failed to load sales history');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...allSales];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter((sale) =>
        sale.product_name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Date filter
    if (filters.startDate) {
      const startDate = new Date(filters.startDate);
      filtered = filtered.filter((sale) => new Date(sale.date) >= startDate);
    }
    if (filters.endDate) {
      const endDate = new Date(filters.endDate);
      endDate.setHours(23, 59, 59);
      filtered = filtered.filter((sale) => new Date(sale.date) <= endDate);
    }

    // Quantity filter
    if (filters.minQuantity) {
      filtered = filtered.filter((sale) => sale.quantity_sold >= parseInt(filters.minQuantity));
    }

    setFilteredSales(filtered);
    setCurrentPage(1);
  };

  const totalProfit = filteredSales.reduce((sum, sale) => sum + sale.profit, 0);
  const totalQuantity = filteredSales.reduce((sum, sale) => sum + sale.quantity_sold, 0);

  // Pagination
  const totalPages = Math.ceil(filteredSales.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentSales = filteredSales.slice(startIndex, endIndex);

  const filterOptions = [
    {
      name: 'startDate',
      label: 'Start Date',
      type: 'date' as const,
    },
    {
      name: 'endDate',
      label: 'End Date',
      type: 'date' as const,
    },
    {
      name: 'minQuantity',
      label: 'Min Quantity',
      type: 'number' as const,
      min: 1,
    },
  ];

  if (loading) {
    return (
      <Layout>
        <div className="page-container">
          <h1>Sales History</h1>
          <TableSkeleton />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="page-container">
        <h1>Sales History</h1>

        {showFinancial && (
          <div className="stats-summary">
            <div className="stat-item">
              <span className="label">Total Sales (Filtered):</span>
              <span className="value">{totalQuantity} units</span>
            </div>
            <div className="stat-item">
              <span className="label">Total Profit (Filtered):</span>
              <span className="value success">${(totalProfit || 0).toFixed(2)}</span>
            </div>
            <div className="stat-item">
              <span className="label">Average per Sale:</span>
              <span className="value">
                ${filteredSales.length > 0 ? ((totalProfit || 0) / filteredSales.length).toFixed(2) : '0.00'}
              </span>
            </div>
          </div>
        )}

        <SearchFilter
          onSearch={setSearchTerm}
          onFilter={setFilters}
          placeholder="Search by product name..."
          filters={filterOptions}
        />

        {currentSales.length > 0 ? (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Product</th>
                  <th>Quantity</th>
                  {showFinancial && <th>Profit</th>}
                  <th>Date & Time</th>
                </tr>
              </thead>
              <tbody>
                {currentSales.map((sale) => (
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

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              itemsPerPage={ITEMS_PER_PAGE}
              totalItems={filteredSales.length}
            />
          </>
        ) : (
          <div className="empty-state">
            <p>No sales found matching your criteria.</p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default SalesHistoryEnhanced;

