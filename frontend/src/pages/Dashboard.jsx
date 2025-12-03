import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Wallet, Users, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = ({ user, setUser }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/dashboard/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data);
    } catch (error) {
      toast.error('Failed to fetch dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout user={user} setUser={setUser}>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
        </div>
      </Layout>
    );
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <Layout user={user} setUser={setUser}>
      <div className="space-y-8 fade-in">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-gray-800">Dashboard</h1>
          <p className="text-gray-600 mt-2">Overview of your society's financial health</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="card-hover border-l-4 border-l-emerald-500" data-testid="total-collection-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Collection</CardTitle>
              <TrendingUp className="w-5 h-5 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-800" data-testid="total-collection-amount">
                {formatCurrency(stats?.total_collection || 0)}
              </div>
              <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                <ArrowUpRight className="w-3 h-3" />
                All time collections
              </p>
            </CardContent>
          </Card>

          <Card className="card-hover border-l-4 border-l-red-500" data-testid="total-expenses-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Expenses</CardTitle>
              <TrendingDown className="w-5 h-5 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-800" data-testid="total-expenses-amount">
                {formatCurrency(stats?.total_expenses || 0)}
              </div>
              <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                <ArrowDownRight className="w-3 h-3" />
                All time expenses
              </p>
            </CardContent>
          </Card>

          <Card className="card-hover border-l-4 border-l-teal-500" data-testid="available-balance-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Available Balance</CardTitle>
              <Wallet className="w-5 h-5 text-teal-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-800" data-testid="available-balance-amount">
                {formatCurrency(stats?.available_balance || 0)}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Current funds available
              </p>
            </CardContent>
          </Card>

          <Card className="card-hover border-l-4 border-l-blue-500" data-testid="total-members-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Members</CardTitle>
              <Users className="w-5 h-5 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-800" data-testid="total-members-count">
                {stats?.total_members || 0}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Contributing members
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Transactions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Collections */}
          <Card data-testid="recent-collections-card">
            <CardHeader>
              <CardTitle className="text-xl">Recent Collections</CardTitle>
            </CardHeader>
            <CardContent>
              {stats?.recent_collections && stats.recent_collections.length > 0 ? (
                <div className="space-y-4">
                  {stats.recent_collections.map((collection) => (
                    <div key={collection.id} className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition-colors" data-testid="collection-item">
                      <div className="flex-1">
                        <p className="font-semibold text-gray-800">{collection.member_name}</p>
                        <p className="text-sm text-gray-600">{collection.purpose}</p>
                        <p className="text-xs text-gray-500 mt-1">{formatDate(collection.date)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-emerald-600">
                          +{formatCurrency(collection.amount)}
                        </p>
                        <p className="text-xs text-gray-500">{collection.payment_method}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-8">No collections yet</p>
              )}
            </CardContent>
          </Card>

          {/* Recent Expenses */}
          <Card data-testid="recent-expenses-card">
            <CardHeader>
              <CardTitle className="text-xl">Recent Expenses</CardTitle>
            </CardHeader>
            <CardContent>
              {stats?.recent_expenses && stats.recent_expenses.length > 0 ? (
                <div className="space-y-4">
                  {stats.recent_expenses.map((expense) => (
                    <div key={expense.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg hover:bg-red-100 transition-colors" data-testid="expense-item">
                      <div className="flex-1">
                        <p className="font-semibold text-gray-800">{expense.category}</p>
                        <p className="text-sm text-gray-600">{expense.description}</p>
                        <p className="text-xs text-gray-500 mt-1">{formatDate(expense.date)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-red-600">
                          -{formatCurrency(expense.amount)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-8">No expenses yet</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Category Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card data-testid="collection-categories-card">
            <CardHeader>
              <CardTitle className="text-xl">Collection Categories</CardTitle>
            </CardHeader>
            <CardContent>
              {stats?.category_breakdown?.collections && Object.keys(stats.category_breakdown.collections).length > 0 ? (
                <div className="space-y-3">
                  {Object.entries(stats.category_breakdown.collections).map(([category, amount]) => (
                    <div key={category} className="flex items-center justify-between">
                      <span className="text-gray-700 font-medium">{category}</span>
                      <span className="text-emerald-600 font-bold">{formatCurrency(amount)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-4">No data available</p>
              )}
            </CardContent>
          </Card>

          <Card data-testid="expense-categories-card">
            <CardHeader>
              <CardTitle className="text-xl">Expense Categories</CardTitle>
            </CardHeader>
            <CardContent>
              {stats?.category_breakdown?.expenses && Object.keys(stats.category_breakdown.expenses).length > 0 ? (
                <div className="space-y-3">
                  {Object.entries(stats.category_breakdown.expenses).map(([category, amount]) => (
                    <div key={category} className="flex items-center justify-between">
                      <span className="text-gray-700 font-medium">{category}</span>
                      <span className="text-red-600 font-bold">{formatCurrency(amount)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-4">No data available</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;
