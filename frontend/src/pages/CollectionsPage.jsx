import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { toast } from 'sonner';
import { Plus, Trash2, CalendarIcon, Search } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CollectionsPage = ({ user, setUser }) => {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    member_name: '',
    amount: '',
    date: new Date(),
    payment_method: '',
    purpose: '',
    category: '',
    notes: ''
  });

  useEffect(() => {
    fetchCollections();
  }, []);

  const fetchCollections = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/collections`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCollections(response.data);
    } catch (error) {
      toast.error('Failed to fetch collections');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API}/collections`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Collection added successfully');
      setDialogOpen(false);
      setFormData({
        member_name: '',
        amount: '',
        date: new Date(),
        payment_method: '',
        purpose: '',
        category: '',
        notes: ''
      });
      fetchCollections();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add collection');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this collection?')) return;
    
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/collections/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Collection deleted successfully');
      fetchCollections();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete collection');
    }
  };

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

  const filteredCollections = collections.filter(c =>
    c.member_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.purpose.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalAmount = filteredCollections.reduce((sum, c) => sum + c.amount, 0);

  if (loading) {
    return (
      <Layout user={user} setUser={setUser}>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout user={user} setUser={setUser}>
      <div className="space-y-6 fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold text-gray-800">Money Collections</h1>
            <p className="text-gray-600 mt-2">Track all society member contributions</p>
          </div>
          {user.is_admin && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700" data-testid="add-collection-button">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Collection
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add New Collection</DialogTitle>
                  <DialogDescription>
                    Record a new money collection from a member
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="member_name">Member Name *</Label>
                      <Input
                        id="member_name"
                        data-testid="collection-member-name-input"
                        placeholder="John Doe"
                        value={formData.member_name}
                        onChange={(e) => setFormData({...formData, member_name: e.target.value})}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="amount">Amount (₹) *</Label>
                      <Input
                        id="amount"
                        type="number"
                        data-testid="collection-amount-input"
                        placeholder="1000"
                        value={formData.amount}
                        onChange={(e) => setFormData({...formData, amount: e.target.value})}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Date *</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            data-testid="collection-date-picker"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !formData.date && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {formData.date ? format(formData.date, "PPP") : <span>Pick a date</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={formData.date}
                            onSelect={(date) => setFormData({...formData, date})}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="payment_method">Payment Method *</Label>
                      <Select onValueChange={(value) => setFormData({...formData, payment_method: value})} required>
                        <SelectTrigger data-testid="collection-payment-method-select">
                          <SelectValue placeholder="Select method" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Cash">Cash</SelectItem>
                          <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                          <SelectItem value="UPI">UPI</SelectItem>
                          <SelectItem value="Cheque">Cheque</SelectItem>
                          <SelectItem value="Card">Card</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="purpose">Purpose *</Label>
                      <Input
                        id="purpose"
                        data-testid="collection-purpose-input"
                        placeholder="Monthly maintenance"
                        value={formData.purpose}
                        onChange={(e) => setFormData({...formData, purpose: e.target.value})}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="category">Category *</Label>
                      <Select onValueChange={(value) => setFormData({...formData, category: value})} required>
                        <SelectTrigger data-testid="collection-category-select">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Maintenance">Maintenance</SelectItem>
                          <SelectItem value="Repairs">Repairs</SelectItem>
                          <SelectItem value="Utilities">Utilities</SelectItem>
                          <SelectItem value="Security">Security</SelectItem>
                          <SelectItem value="Events">Events</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes (Optional)</Label>
                    <Input
                      id="notes"
                      data-testid="collection-notes-input"
                      placeholder="Any additional information"
                      value={formData.notes}
                      onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    />
                  </div>

                  <Button type="submit" className="w-full bg-gradient-to-r from-emerald-600 to-teal-600" data-testid="collection-submit-button">
                    Add Collection
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Stats */}
        <Card className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white" data-testid="collections-stats-card">
          <CardContent className="p-6">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-emerald-100 text-sm">Total Collections</p>
                <p className="text-4xl font-bold mt-1" data-testid="total-collections-amount">{formatCurrency(totalAmount)}</p>
              </div>
              <div className="text-right">
                <p className="text-emerald-100 text-sm">Total Entries</p>
                <p className="text-4xl font-bold mt-1" data-testid="total-collections-count">{filteredCollections.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <Input
            placeholder="Search by member name, purpose, or category..."
            data-testid="collections-search-input"
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Collections List */}
        <Card data-testid="collections-list-card">
          <CardHeader>
            <CardTitle>All Collections</CardTitle>
          </CardHeader>
          <CardContent>
            {filteredCollections.length > 0 ? (
              <div className="space-y-4">
                {filteredCollections.map((collection) => (
                  <div
                    key={collection.id}
                    className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition-colors gap-4"
                    data-testid="collection-item"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="font-bold text-lg text-gray-800">{collection.member_name}</p>
                        <span className="px-2 py-0.5 text-xs font-semibold bg-emerald-200 text-emerald-800 rounded-full">
                          {collection.category}
                        </span>
                      </div>
                      <p className="text-gray-700 font-medium">{collection.purpose}</p>
                      <div className="flex flex-wrap gap-3 mt-2 text-sm text-gray-600">
                        <span>📅 {formatDate(collection.date)}</span>
                        <span>💳 {collection.payment_method}</span>
                        {collection.notes && <span>📝 {collection.notes}</span>}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">Added by {collection.added_by}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className="text-2xl font-bold text-emerald-600">
                        {formatCurrency(collection.amount)}
                      </p>
                      {user.is_admin && (
                        <Button
                          variant="destructive"
                          size="icon"
                          data-testid="delete-collection-button"
                          onClick={() => handleDelete(collection.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-12">No collections found</p>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default CollectionsPage;
