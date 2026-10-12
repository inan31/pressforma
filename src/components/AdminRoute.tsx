import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
export default function AdminRoute(){const {isAdmin,accessLoading}=useAuth();if(accessLoading)return <p className="p-8 text-muted-foreground">অপেক্ষা করুন…</p>;return isAdmin?<Outlet/>:<Navigate to="/account" replace/>;}
