import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Mail, User, Shield, Calendar } from 'lucide-react';

const ProfilePage = ({ user, setUser }) => {
  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  return (
    <Layout user={user} setUser={setUser}>
      <div className="max-w-4xl mx-auto space-y-8 fade-in">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-gray-800">My Profile</h1>
          <p className="text-gray-600 mt-2">View and manage your account information</p>
        </div>

        {/* Profile Card */}
        <Card className="shadow-xl" data-testid="profile-card">
          <CardHeader className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-t-lg">
            <div className="flex items-center gap-6">
              <Avatar className="w-24 h-24 border-4 border-white shadow-lg">
                <AvatarFallback className="bg-white text-emerald-600 text-3xl font-bold">
                  {getInitials(user.full_name)}
                </AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-3xl font-bold" data-testid="profile-name">
                  {user.full_name}
                </CardTitle>
                <p className="text-emerald-100 mt-2" data-testid="profile-email">{user.email}</p>
                {user.is_admin && (
                  <Badge className="mt-3 bg-white text-emerald-700 hover:bg-gray-100" data-testid="profile-admin-badge">
                    <Shield className="w-3 h-3 mr-1" />
                    Administrator
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-gray-600">
                  <User className="w-5 h-5" />
                  <span className="font-semibold">Full Name</span>
                </div>
                <p className="text-lg text-gray-800 pl-7">{user.full_name}</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-gray-600">
                  <Mail className="w-5 h-5" />
                  <span className="font-semibold">Email Address</span>
                </div>
                <p className="text-lg text-gray-800 pl-7">{user.email}</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-gray-600">
                  <Shield className="w-5 h-5" />
                  <span className="font-semibold">Role</span>
                </div>
                <p className="text-lg text-gray-800 pl-7">
                  {user.is_admin ? 'Administrator' : 'Member'}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-gray-600">
                  <Calendar className="w-5 h-5" />
                  <span className="font-semibold">Member Since</span>
                </div>
                <p className="text-lg text-gray-800 pl-7">
                  {formatDate(user.created_at)}
                </p>
              </div>
            </div>

            {/* Permissions */}
            <div className="mt-8 pt-6 border-t">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Permissions</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-700">View Dashboard</span>
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                    Allowed
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-700">View Collections</span>
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                    Allowed
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-700">View Expenses</span>
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                    Allowed
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-700">Add/Manage Collections & Expenses</span>
                  {user.is_admin ? (
                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                      Allowed
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="bg-red-50 text-red-700 border-red-300">
                      Restricted
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default ProfilePage;
