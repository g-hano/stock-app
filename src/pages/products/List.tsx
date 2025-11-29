import React, { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { productsAPI } from '../../services/api';
import '../../styles/products.css';

interface Product {
  product_id: number;
  name: string;
  quantity: number;
  buy_price: number;
  sell_price: number;
  last_update: string;
}

const ProductList: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await productsAPI.getAll();
      // Convert string prices to numbers
      const products = response.data.map((product: any) => ({
        ...product,
        buy_price: parseFloat(product.buy_price),
        sell_price: parseFloat(product.sell_price),
        quantity: parseInt(product.quantity)
      }));
      setProducts(products);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const calculateProfit = (buyPrice: number, sellPrice: number) => {
    return ((sellPrice - buyPrice) / buyPrice * 100).toFixed(1);
  };

  if (loading) {
    return <Layout><div className="loading">Loading...</div></Layout>;
  }

  return (
    <Layout>
      <div className="page-container">
        <h1>Product List</h1>

        <div className="search-bar">
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="stats-summary">
          <div className="stat-item">
            <span className="label">Total Products:</span>
            <span className="value">{products.length}</span>
          </div>
          <div className="stat-item">
            <span className="label">In Stock:</span>
            <span className="value">{products.filter(p => p.quantity > 0).length}</span>
          </div>
          <div className="stat-item">
            <span className="label">Low Stock:</span>
            <span className="value warning">{products.filter(p => p.quantity < 3).length}</span>
          </div>
        </div>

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
            {filteredProducts.map((product) => (
              <tr 
                key={product.product_id}
                className={product.quantity < 3 ? 'low-stock' : ''}
              >
                <td>{product.product_id}</td>
                <td>
                  {product.name}
                  {product.quantity < 3 && <span className="badge badge-warning">Low Stock</span>}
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

        {filteredProducts.length === 0 && (
          <div className="empty-state">
            <p>No products found.</p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default ProductList;

