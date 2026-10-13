import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
type Access = { status: string; started_at: string; hold_reason: string; subscription_start?: string|null; subscription_end?: string|null };
type AuthValue = { user:User|null;session:Session|null;loading:boolean;accessLoading:boolean;isAdmin:boolean;access:Access|null;refreshAccess:()=>Promise<void>;signOut:()=>Promise<void> };
const AuthCtx=createContext<AuthValue>({user:null,session:null,loading:true,accessLoading:true,isAdmin:false,access:null,refreshAccess:async()=>{},signOut:async()=>{}});
export function AuthProvider({children}:{children:ReactNode}){
 const [session,setSession]=useState<Session|null>(null),[loading,setLoading]=useState(true),[accessLoading,setAccessLoading]=useState(true),[isAdmin,setAdmin]=useState(false),[access,setAccess]=useState<Access|null>(null);
 async function refreshAccess(){
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){setAdmin(false);setAccess(null);setAccessLoading(false);return;}
  const [{data:roles},{data:a}]=await Promise.all([supabase.from('user_roles').select('role').eq('user_id',user.id),supabase.from('account_access').select('status,started_at,hold_reason,subscription_start,subscription_end').eq('user_id',user.id).maybeSingle()]);
  setAdmin(roles?.some(r=>r.role==='admin')??false);setAccess(a);setAccessLoading(false);
 }
 useEffect(()=>{const {data:sub}=supabase.auth.onAuthStateChange((_e,s)=>{setSession(s);setLoading(false);});supabase.auth.getSession().then(({data})=>{setSession(data.session);setLoading(false);});return()=>sub.subscription.unsubscribe();},[]);
 useEffect(()=>{setAccessLoading(true);setAdmin(false);setAccess(null);void refreshAccess();const timer=window.setInterval(()=>void refreshAccess(),15000);const focus=()=>void refreshAccess();window.addEventListener('focus',focus);return()=>{clearInterval(timer);window.removeEventListener('focus',focus)};},[session?.user.id]);
 return <AuthCtx.Provider value={{session,user:session?.user??null,loading,accessLoading,isAdmin,access,refreshAccess,signOut:async()=>{await supabase.auth.signOut();}}}>{children}</AuthCtx.Provider>;
}
export function useAuth(){return useContext(AuthCtx)}
