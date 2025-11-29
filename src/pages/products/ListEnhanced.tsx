import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { productsAPI } from '../../services/api';
import SearchFilter from '../../components/SearchFilter';
import Pagination from '../../components/Pagination';
import { TableSkeleton, StatsSkeleton } from '../../components/LoadingSkeleton';
import { toast } from 'react-toastify';
import '../../styles/products.css';

interface Product {
  product_id: number;
  name: string;
  quantity: number;
  buy_price: number;
  sell_price: number;
  last_update: string;
}

const ITEMS_PER_PAGE = 10;

const ProductListEnhanced: React.FC = () => {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<any>({});

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchTerm, filters, allProducts]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const response = await productsAPI.getAll();
      // Convert string prices to numbers
      const products = response.data.map((product: any) => ({
        ...product,
        buy_price: parseFloat(product.buy_price),
        sell_price: parseFloat(product.sell_price),
        quantity: parseInt(product.quantity)
      }));
      setAllProducts(products);
      toast.success('Products loaded successfully');
    } catch (error) {
      console.error('Failed to fetch products:', error);
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...allProducts];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter((product) =>
        product.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Stock level filter
    if (filters.stockLevel) {
      if (filters.stockLevel === 'low') {
        filtered = filtered.filter((p) => p.quantity < 3);
      } else if (filters.stockLevel === 'medium') {
        filtered = filtered.filter((p) => p.quantity >= 3 && p.quantity < 10);
      } else if (filters.stockLevel === 'high') {
        filtered = filtered.filter((p) => p.quantity >= 10);
      }
    }

    // Price range filter
    if (filters.minPrice) {
      filtered = filtered.filter((p) => p.sell_price >= parseFloat(filters.minPrice));
    }
    if (filters.maxPrice) {
      filtered = filtered.filter((p) => p.sell_price <= parseFloat(filters.maxPrice));
    }

    setFilteredProducts(filtered);
    setCurrentPage(1); // Reset to first page when filters change
  };

  const calculateProfit = (buyPrice: number, sellPrice: number) => {
    return ((sellPrice - buyPrice) / buyPrice * 100).toFixed(1);
  };

  // Pagination
  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentProducts = filteredProducts.slice(startIndex, endIndex);

  const filterOptions = [
    {
      name: 'stockLevel',
      label: 'Stock Level',
      type: 'select' as const,
      options: [
        { value: 'low', label: 'Low (< 3)' },
        { value: 'medium', label: 'Medium (3-9)' },
        { value: 'high', label: 'High (≥ 10)' },
      ],
    },
    {
      name: 'minPrice',
      label: 'Min Price',
      type: 'number' as const,
      min: 0,
    },
    {
      name: 'maxPrice',
      label: 'Max Price',
      type: 'number' as const,
      min: 0,
    },
  ];

  if (loading) {
    return (
      <Layout>
        <div className="page-container">
          <h1>Product List</h1>
          <StatsSkeleton />
          <TableSkeleton />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="page-container">
        <h1>Product List</h1>

        <div className="stats-summary">
          <div className="stat-item">
            <span className="label">Total Products:</span>
            <span className="value">{allProducts.length}</span>
          </div>
          <div className="stat-item">
            <span className="label">In Stock:</span>
            <span className="value">{allProducts.filter(p => p.quantity > 0).length}</span>
          </div>
          <div className="stat-item">
            <span className="label">Low Stock:</span>
            <span className="value warning">{allProducts.filter(p => p.quantity < 3).length}</span>
          </div>
          <div className="stat-item">
            <span className="label">Showing:</span>
            <span className="value">{filteredProducts.length}</span>
          </div>
        </div>

        <SearchFilter
          onSearch={setSearchTerm}
          onFilter={setFilters}
          placeholder="Search products by name..."
          filters={filterOptions}
        />

        {currentProducts.length > 0 ? (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Quantity</th>
                  <th>Buy Price</th>
                  <th>Sell Price</th>
                  <th>Profit Margin</th>
                  <th>Last Update</th>
                </tr>
              </thead>
              <tbody>
                {currentProducts.map((product) => (
                  <tr 
                    key={product.product_id}
                    className={product.quantity < 3 ? 'low-stock' : ''}
                  >
                    <td>{product.product_id}</td>
                    <td>
                      {product.name}
                      {product.quantity < 3 && <span className="badge badge-warning">Low Stock</span>}
                      {product.quantity === 0 && <span className="badge badge-danger">Out of Stock</span>}
                    </td>
                    <td className={product.quantity < 3 ? 'text-warning' : ''}>
                      {product.quantity}
                    </td>
                    <td>${product.buy_price.toFixed(2)}</td>
                    <td>${product.sell_price.toFixed(2)}</td>
                    <td className="text-success">
                      {calculateProfit(product.buy_price, product.sell_price)}%
                    </td>
                    <td>{new Date(product.last_update).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              itemsPerPage={ITEMS_PER_PAGE}
              totalItems={filteredProducts.length}
            />
          </>
        ) : (
          <div className="empty-state">
            <p>No products found matching your criteria.</p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default ProductListEnhanced;

