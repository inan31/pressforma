import { Outlet } from 'react-router-dom';
import AdminSidebar from './AdminSidebar';
import ProtectedRoute from './ProtectedRoute';

const BlogAdminLayout = () => {
  return (
    <ProtectedRoute>
      <div className="min-h-screen flex bg-background">
        <AdminSidebar />
        <main className="flex-1 p-4 md:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </ProtectedRoute>
  );
};

export default BlogAdminLayout;
