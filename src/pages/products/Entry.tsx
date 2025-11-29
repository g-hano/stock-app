import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import Layout from '../../components/Layout';
import { productsAPI } from '../../services/api';
import { toast } from 'react-toastify';
import '../../styles/products.css';

interface ProductFormData {
  name: string;
  quantity: number;
  buy_price: number;
  sell_price: number;
}

const ProductEntry: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors }, reset, watch } = useForm<ProductFormData>();
  
  const buyPrice = watch('buy_price');
  const sellPrice = watch('sell_price');

  const onSubmit = async (data: ProductFormData) => {
    setLoading(true);

    try {
      const response = await productsAPI.create(data);
      toast.success(response.data.message || 'Product added successfully!');
      reset();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add product');
    } finally {
      setLoading(false);
    }
  };

  const calculateMargin = () => {
    const buy = parseFloat(buyPrice as any);
    const sell = parseFloat(sellPrice as any);
    if (!isNaN(buy) && !isNaN(sell) && buy > 0) {
      return ((sell - buy) / buy * 100).toFixed(1);
    }
    return null;
  };

  return (
    <Layout>
      <div className="page-container">
        <h1>Product Entry</h1>

        <div className="form-card">
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="form-group">
              <label htmlFor="name">Product Name *</label>
              <input
                type="text"
                id="name"
                {...register('name', { 
                  required: 'Product name is required',
                  minLength: { value: 2, message: 'Name must be at least 2 characters' },
                  maxLength: { value: 100, message: 'Name must not exceed 100 characters' }
                })}
                disabled={loading}
                className={errors.name ? 'error' : ''}
              />
              {errors.name && <span className="error-message">{errors.name.message}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="quantity">Quantity *</label>
              <input
                type="number"
                id="quantity"
                {...register('quantity', { 
                  required: 'Quantity is required',
                  min: { value: 0, message: 'Quantity cannot be negative' },
                  valueAsNumber: true
                })}
                disabled={loading}
                className={errors.quantity ? 'error' : ''}
              />
              {errors.quantity && <span className="error-message">{errors.quantity.message}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="buy_price">Buy Price ($) *</label>
              <input
                type="number"
                id="buy_price"
                step="0.01"
                {...register('buy_price', { 
                  required: 'Buy price is required',
                  min: { value: 0.01, message: 'Buy price must be greater than 0' },
                  valueAsNumber: true
                })}
                disabled={loading}
                className={errors.buy_price ? 'error' : ''}
              />
              {errors.buy_price && <span className="error-message">{errors.buy_price.message}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="sell_price">Sell Price ($) *</label>
              <input
                type="number"
                id="sell_price"
                step="0.01"
                {...register('sell_price', { 
                  required: 'Sell price is required',
                  min: { value: 0.01, message: 'Sell price must be greater than 0' },
                  valueAsNumber: true,
                  validate: (value) => 
                    !buyPrice || value >= buyPrice || 'Sell price should be greater than or equal to buy price'
                })}
                disabled={loading}
                className={errors.sell_price ? 'error' : ''}
              />
              {errors.sell_price && <span className="error-message">{errors.sell_price.message}</span>}
            </div>

            {(() => {
              const margin = calculateMargin();
              if (margin !== null) {
                return (
                  <div className="profit-preview">
                    <strong>Profit Margin:</strong> {margin}%
                    {parseFloat(margin) < 0 && (
                      <span className="warning-text"> (Loss!)</span>
                    )}
                  </div>
                );
              }
              return null;
            })()}

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Adding...' : 'Add Product'}
            </button>
          </form>
        </div>

        <div className="info-box">
          <h3>ℹ️ Note</h3>
          <p>If a product with the same name already exists, the quantity will be added to the existing stock and prices will be updated.</p>
        </div>
      </div>
    </Layout>
  );
};

export default ProductEntry;

