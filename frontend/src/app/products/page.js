'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../api/client';
import Link from 'next/link';
import { FiPlus, FiShoppingCart, FiEdit2, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function ProductsPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 0,
  });
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [orderLoading, setOrderLoading] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, [pagination.page]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      console.log('Fetching products...');
      const response = await api.get(
        `/products?page=${pagination.page}&limit=12`,
      );
      console.log('Products fetched:', response.data);
      setProducts(response.data.products || []);
      setPagination({
        page: response.data.pagination.page,
        total: response.data.pagination.total,
        totalPages: response.data.pagination.totalPages,
      });
    } catch (error) {
      console.error('Failed to load products:', error);
      toast.error(
        'Failed to load products: ' +
          (error.response?.data?.error || error.message),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOrder = async () => {
    if (!user) {
      toast.error('Please login to place orders');
      return;
    }

    setOrderLoading(true);
    try {
      const orderData = {
        items: [
          { product_id: selectedProduct.id, quantity: parseInt(quantity) },
        ],
      };
      console.log('Placing order:', orderData);

      const response = await api.post('/orders', orderData);
      console.log('Order placed:', response.data);

      toast.success(`Order placed for ${quantity} × ${selectedProduct.name}`);
      setShowOrderModal(false);
      setQuantity(1);
      fetchProducts(); // Refresh stock
    } catch (error) {
      console.error('Order error:', error);
      toast.error(error.response?.data?.error || 'Failed to place order');
    } finally {
      setOrderLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link
                href="/dashboard"
                className="text-xl font-bold text-gray-900"
              >
                Order Allocation System
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/products" className="text-blue-600 font-medium">
                Products
              </Link>
              <Link
                href="/orders"
                className="text-gray-700 hover:text-gray-900"
              >
                Orders
              </Link>
              {user && (
                <button
                  onClick={() => {
                    localStorage.removeItem('token');
                    window.location.href = '/login';
                  }}
                  className="text-red-600 hover:text-red-700"
                >
                  Logout
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-gray-900">Products</h1>
            {user && (
              <Link
                href="/products/new"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                <FiPlus />
                <span>Add Product</span>
              </Link>
            )}
          </div>

          {products.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-8 text-center">
              <p className="text-gray-500">No products found.</p>
              {user && (
                <Link
                  href="/products/new"
                  className="text-blue-600 hover:text-blue-700 mt-2 inline-block"
                >
                  Create your first product
                </Link>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
                  >
                    <div className="p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        {product.name}
                      </h3>
                      <div className="flex justify-between items-center mb-4">
                        <span className="text-2xl font-bold text-blue-600">
                          ₹{parseFloat(product.price).toFixed(2)}
                        </span>
                        <span
                          className={`text-sm font-medium ${product.stock > 0 ? 'text-green-600' : 'text-red-600'}`}
                        >
                          Stock: {product.stock}
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedProduct(product);
                          setShowOrderModal(true);
                        }}
                        disabled={product.stock === 0}
                        className={`w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 ${
                          product.stock === 0
                            ? 'opacity-50 cursor-not-allowed'
                            : ''
                        }`}
                      >
                        <FiShoppingCart />
                        <span>Buy Now</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="flex justify-center space-x-2 mt-8">
                  <button
                    onClick={() =>
                      setPagination({
                        ...pagination,
                        page: pagination.page - 1,
                      })
                    }
                    disabled={pagination.page === 1}
                    className="px-4 py-2 border rounded-lg disabled:opacity-50 hover:bg-gray-50"
                  >
                    Previous
                  </button>
                  <span className="px-4 py-2">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    onClick={() =>
                      setPagination({
                        ...pagination,
                        page: pagination.page + 1,
                      })
                    }
                    disabled={pagination.page === pagination.totalPages}
                    className="px-4 py-2 border rounded-lg disabled:opacity-50 hover:bg-gray-50"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Order Modal */}
      {showOrderModal && selectedProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold mb-4">Place Order</h2>
            <div className="mb-4">
              <p className="text-gray-600">
                Product:{' '}
                <span className="font-semibold">{selectedProduct.name}</span>
              </p>
              <p className="text-gray-600">
                Price:{' '}
                <span className="font-semibold">
                  ₹{parseFloat(selectedProduct.price).toFixed(2)}
                </span>
              </p>
              <p className="text-gray-600">
                Available Stock:{' '}
                <span className="font-semibold">{selectedProduct.stock}</span>
              </p>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Quantity
              </label>
              <input
                type="number"
                min="1"
                max={selectedProduct.stock}
                value={quantity}
                onChange={(e) =>
                  setQuantity(
                    Math.min(
                      selectedProduct.stock,
                      Math.max(1, parseInt(e.target.value) || 1),
                    ),
                  )
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-sm text-gray-500 mt-1">
                Total: ₹
                {(parseFloat(selectedProduct.price) * quantity).toFixed(2)}
              </p>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setShowOrderModal(false);
                  setQuantity(1);
                }}
                className="flex-1 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                onClick={handleOrder}
                disabled={orderLoading}
                className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {orderLoading ? 'Processing...' : 'Confirm Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
