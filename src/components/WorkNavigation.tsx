import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { rememberWorkPath } from '@/lib/adminNavigation';

export default function WorkNavigation() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => { rememberWorkPath(pathname + search + hash); }, [pathname, search, hash]);
  return null;
}