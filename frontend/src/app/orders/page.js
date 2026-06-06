'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/app/api/client';
import Link from 'next/link';
import {
  FiXCircle,
  FiChevronDown,
  FiChevronUp,
  FiPackage,
  FiCalendar,
} from 'react-icons/fi';
import { FaRupeeSign } from 'react-icons/fa';
import toast from 'react-hot-toast';

export default function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 0,
  });

  useEffect(() => {
    fetchOrders();
  }, [pagination.page]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await api.get(
        `/orders/my-orders?page=${pagination.page}&limit=10`,
      );
      console.log('Orders response:', response.data);
      setOrders(response.data.orders || []);
      setPagination({
        page: response.data.pagination.page,
        total: response.data.pagination.total,
        totalPages: response.data.pagination.totalPages,
      });
    } catch (error) {
      console.error('Failed to load orders:', error);
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!confirm('Are you sure you want to cancel this order?')) return;

    try {
      await api.patch(`/orders/${orderId}/cancel`);
      toast.success('Order cancelled successfully');
      fetchOrders();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to cancel order');
    }
  };

  const toggleOrderDetails = (orderId) => {
    if (expandedOrder === orderId) {
      setExpandedOrder(null);
    } else {
      setExpandedOrder(orderId);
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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Navbar */}
      <nav className="bg-white shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link
                href="/dashboard"
                className="text-xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent"
              >
                Order Allocation System
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                href="/products"
                className="text-gray-700 hover:text-blue-600 transition-colors px-3 py-2 rounded-md"
              >
                Products
              </Link>
              <Link
                href="/orders"
                className="text-blue-600 font-medium px-3 py-2 rounded-md bg-blue-50"
              >
                Orders
              </Link>
              <button
                onClick={() => {
                  localStorage.removeItem('token');
                  window.location.href = '/login';
                }}
                className="text-red-600 hover:text-red-700 px-3 py-2 rounded-md"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">My Orders</h1>
          <p className="text-gray-600 mt-2">View and manage all your orders</p>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gray-100 rounded-full mb-4">
              <FiPackage className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No orders yet
            </h3>
            <p className="text-gray-500 mb-6">
              Start shopping to see your orders here
            </p>
            <Link
              href="/products"
              className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-6">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl transition-shadow duration-300"
                >
                  {/* Order Header */}
                  <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wider">
                          Order ID
                        </p>
                        <p className="text-lg font-bold text-gray-900">
                          #{order.id}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wider flex items-center gap-1">
                          <FiCalendar size={12} /> Date
                        </p>
                        <p className="text-sm text-gray-700">
                          {new Date(order.created_at).toLocaleDateString(
                            'en-IN',
                            {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            },
                          )}
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(order.created_at).toLocaleTimeString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wider flex items-center gap-1">
                          <FaRupeeSign size={12} /> Total Amount
                        </p>
                        <p className="text-xl font-bold text-blue-600">
                          ₹{parseFloat(order.total_amount).toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wider">
                          Status
                        </p>
                        <span
                          className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
                            order.status === 'COMPLETED'
                              ? 'bg-green-100 text-green-800'
                              : order.status === 'CANCELLED'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 justify-end">
                        {order.status === 'COMPLETED' && (
                          <button
                            onClick={() => handleCancelOrder(order.id)}
                            className="flex items-center gap-1 px-4 py-2 text-red-600 hover:text-red-700 border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
                          >
                            <FiXCircle size={16} />
                            <span>Cancel</span>
                          </button>
                        )}
                        <button
                          onClick={() => toggleOrderDetails(order.id)}
                          className="flex items-center gap-1 px-4 py-2 text-blue-600 hover:text-blue-700 border border-blue-300 rounded-lg hover:bg-blue-50 transition-colors"
                        >
                          {expandedOrder === order.id ? (
                            <>
                              <FiChevronUp size={16} />
                              <span>Hide Details</span>
                            </>
                          ) : (
                            <>
                              <FiChevronDown size={16} />
                              <span>View Details</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Order Items */}
                  {expandedOrder === order.id && (
                    <div className="px-6 py-6 bg-white">
                      <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <FiPackage className="text-blue-600" />
                        Order Items
                      </h4>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b-2 border-gray-200">
                              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">
                                Product
                              </th>
                              <th className="text-center py-3 px-4 text-sm font-semibold text-gray-600">
                                Quantity
                              </th>
                              <th className="text-right py-3 px-4 text-sm font-semibold text-gray-600">
                                Unit Price
                              </th>
                              <th className="text-right py-3 px-4 text-sm font-semibold text-gray-600">
                                Total
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {order.items && order.items.length > 0 ? (
                              order.items.map((item, idx) => (
                                <tr
                                  key={idx}
                                  className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                                >
                                  <td className="py-3 px-4">
                                    <div>
                                      <p className="font-medium text-gray-900">
                                        {item.product_name ||
                                          `Product #${item.product_id}`}
                                      </p>
                                      <p className="text-xs text-gray-500">
                                        ID: {item.product_id}
                                      </p>
                                    </div>
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    <span className="inline-flex items-center justify-center px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                                      {item.quantity}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-right text-gray-700">
                                    ₹{parseFloat(item.unit_price).toFixed(2)}
                                  </td>
                                  <td className="py-3 px-4 text-right font-semibold text-gray-900">
                                    ₹{parseFloat(item.total_price).toFixed(2)}
                                  </td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td
                                  colSpan="4"
                                  className="py-8 text-center text-gray-500"
                                >
                                  <div className="flex flex-col items-center gap-2">
                                    <FiPackage
                                      size={32}
                                      className="text-gray-300"
                                    />
                                    <p>No items found for this order</p>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </tbody>
                          {order.items && order.items.length > 0 && (
                            <tfoot>
                              <tr className="border-t-2 border-gray-200 bg-gray-50">
                                <td
                                  colSpan="3"
                                  className="py-3 px-4 text-right font-semibold text-gray-900"
                                >
                                  Grand Total
                                </td>
                                <td className="py-3 px-4 text-right font-bold text-lg text-blue-600">
                                  ₹{parseFloat(order.total_amount).toFixed(2)}
                                </td>
                              </tr>
                            </tfoot>
                          )}
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex justify-center items-center gap-3 mt-8">
                <button
                  onClick={() =>
                    setPagination({
                      ...pagination,
                      page: pagination.page - 1,
                    })
                  }
                  disabled={pagination.page === 1}
                  className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                <div className="flex gap-2">
                  {[...Array(Math.min(pagination.totalPages, 5))].map(
                    (_, i) => {
                      let pageNum;
                      if (pagination.totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (pagination.page <= 3) {
                        pageNum = i + 1;
                      } else if (pagination.page >= pagination.totalPages - 2) {
                        pageNum = pagination.totalPages - 4 + i;
                      } else {
                        pageNum = pagination.page - 2 + i;
                      }

                      return (
                        <button
                          key={pageNum}
                          onClick={() =>
                            setPagination({
                              ...pagination,
                              page: pageNum,
                            })
                          }
                          className={`px-3 py-2 rounded-lg transition-colors ${
                            pagination.page === pageNum
                              ? 'bg-blue-600 text-white'
                              : 'bg-white text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    },
                  )}
                </div>
                <button
                  onClick={() =>
                    setPagination({
                      ...pagination,
                      page: pagination.page + 1,
                    })
                  }
                  disabled={pagination.page === pagination.totalPages}
                  className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
