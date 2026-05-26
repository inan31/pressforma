import { Helmet } from 'react-helmet-async';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { User, Shield } from 'lucide-react';

export default function SettingsAdmin() {
  const { user } = useAuth();

  return (
    <>
      <Helmet>
        <title>সেটিংস - Admin</title>
      </Helmet>

      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">সেটিংস</h1>
          <p className="text-muted-foreground">অ্যাডমিন প্যানেল সেটিংস</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                অ্যাকাউন্ট তথ্য
              </CardTitle>
              <CardDescription>আপনার অ্যাকাউন্টের বিস্তারিত</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                <span className="text-sm text-muted-foreground">ইমেইল</span>
                <span className="text-sm font-medium">{user?.email}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                <span className="text-sm text-muted-foreground">ইউজার আইডি</span>
                <span className="text-sm font-medium font-mono truncate max-w-[200px]">{user?.id}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                <span className="text-sm text-muted-foreground">তৈরির তারিখ</span>
                <span className="text-sm font-medium">
                  {user?.created_at ? new Date(user.created_at).toLocaleDateString('bn-BD') : 'N/A'}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                নিরাপত্তা
              </CardTitle>
              <CardDescription>নিরাপত্তা সম্পর্কিত তথ্য</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                <span className="text-sm text-muted-foreground">ভূমিকা</span>
                <span className="text-sm font-medium text-status-running">অ্যাডমিন</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                <span className="text-sm text-muted-foreground">সর্বশেষ লগইন</span>
                <span className="text-sm font-medium">
                  {user?.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString('bn-BD') : 'N/A'}
                </span>
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
    </>
  );
}
