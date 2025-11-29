import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Layout from '../../components/Layout';
import { salesAPI, productsAPI } from '../../services/api';
import { toast } from 'react-toastify';
import '../../styles/sales.css';

interface Product {
  product_id: number;
  name: string;
  quantity: number;
  sell_price: number;
}

interface SaleFormData {
  product_id: number;
  quantity_sold: number;
}

const SalesExit: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors }, reset, watch, setValue } = useForm<SaleFormData>();
  
  const selectedProductId = watch('product_id');
  const quantityRaw = watch('quantity_sold');
  // Convert to safe number, defaulting to 0 if NaN or invalid
  const quantity = !isNaN(quantityRaw) && quantityRaw > 0 ? quantityRaw : 0;

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await productsAPI.getAll();
      // Convert string prices to numbers
      const products = response.data.map((product: any) => ({
        ...product,
        sell_price: parseFloat(product.sell_price) || 0,
        quantity: parseInt(product.quantity) || 0
      }));
      const availableProducts = products.filter((p: Product) => p.quantity > 0);
      setProducts(availableProducts);
    } catch (error) {
      console.error('Failed to fetch products:', error);
      toast.error('Failed to load products');
    }
  };

  const onSubmit = async (data: SaleFormData) => {
    setLoading(true);

    try {
      const response = await salesAPI.create(data);
      const profit = parseFloat(response.data.profit) || 0;
      toast.success(`Sale recorded! Profit: $${profit.toFixed(2)}`);
      reset();
      fetchProducts(); // Refresh product list
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to record sale');
    } finally {
      setLoading(false);
    }
  };

  const selectedProduct = products.find((p) => p.product_id === selectedProductId);

  return (
    <Layout>
      <div className="page-container">
        <h1>Record Sale</h1>

        <div className="form-card">
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="form-group">
              <label htmlFor="product">Select Product *</label>
              <select
                id="product"
                {...register('product_id', { 
                  required: 'Please select a product',
                  valueAsNumber: true
                })}
                disabled={loading}
                className={errors.product_id ? 'error' : ''}
              >
                <option value="">-- Select a product --</option>
                {products.map((product) => (
                  <option key={product.product_id} value={product.product_id}>
                    {product.name} (Available: {product.quantity})
                  </option>
                ))}
              </select>
              {errors.product_id && <span className="error-message">{errors.product_id.message}</span>}
            </div>

            {selectedProduct && (
              <div className="product-info">
                <p><strong>Price:</strong> ${(selectedProduct.sell_price || 0).toFixed(2)}</p>
                <p><strong>Available Stock:</strong> {selectedProduct.quantity}</p>
              </div>
            )}

            <div className="form-group">
              <label htmlFor="quantity">Quantity *</label>
              <input
                type="number"
                id="quantity"
                {...register('quantity_sold', { 
                  required: 'Quantity is required',
                  min: { value: 1, message: 'Quantity must be at least 1' },
                  max: { 
                    value: selectedProduct?.quantity || 1, 
                    message: `Only ${selectedProduct?.quantity || 0} units available`
                  },
                  valueAsNumber: true
                })}
                disabled={loading || !selectedProductId}
                className={errors.quantity_sold ? 'error' : ''}
              />
              {errors.quantity_sold && <span className="error-message">{errors.quantity_sold.message}</span>}
            </div>

            {selectedProduct && quantity > 0 && (
              <div className="sale-summary">
                <h3>Sale Summary</h3>
                <p><strong>Total:</strong> ${(selectedProduct.sell_price * quantity).toFixed(2)}</p>
                <p><strong>Quantity:</strong> {quantity} units</p>
                <p><strong>Remaining Stock:</strong> {selectedProduct.quantity - quantity} units</p>
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={loading || !selectedProductId}>
              {loading ? 'Recording...' : 'Record Sale'}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
};

export default SalesExit;

