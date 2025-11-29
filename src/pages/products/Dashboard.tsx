import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { productsAPI } from '../../services/api';
import '../../styles/products.css';

interface Product {
  product_id: number;
  name: string;
  quantity: number;
}

const ProductDashboard: React.FC = () => {
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLowStockProducts();
  }, []);

  const fetchLowStockProducts = async () => {
    try {
      const response = await productsAPI.getAll();
      const lowStock = response.data.filter((p: Product) => p.quantity < 3);
      setLowStockProducts(lowStock);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <Layout><div className="loading">Loading...</div></Layout>;
  }

  return (
    <Layout>
      <div className="page-container">
        <h1>Dashboard</h1>

        <div className="dashboard-section">
          <h2>⚠️ Low Stock Alerts</h2>
          
          {lowStockProducts.length > 0 ? (
            <div className="alerts-container">
              {lowStockProducts.map((product) => (
                <div key={product.product_id} className="alert-card warning">
                  <div className="alert-icon">⚠️</div>
                  <div className="alert-content">
                    <h3>{product.name}</h3>
                    <p>Only <strong>{product.quantity}</strong> units remaining in stock</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="info-box success">
              <p>✅ All products are adequately stocked!</p>
            </div>
          )}
        </div>

        <div className="info-box">
          <h3>ℹ️ Quick Info</h3>
          <p>Low stock threshold is set to 3 units. Products below this threshold will appear here.</p>
        </div>
      </div>
    </Layout>
  );
};

export default ProductDashboard;

