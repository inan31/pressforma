import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { runFirstDefaults } from '@/lib/defaults';
import { claimDevice } from '@/lib/deviceOwner';
import { syncSettings, stopSettingsSync } from '@/lib/settingsSync';
import { accountEnabled } from '@/lib/adminRules';
type Access = { status: string; started_at: string; hold_reason: string; subscription_start?: string|null; subscription_end?: string|null; trial_ends_at?: string|null };
type AuthValue = { user:User|null;session:Session|null;loading:boolean;accessLoading:boolean;isAdmin:boolean;access:Access|null;readOnly:boolean;refreshAccess:()=>Promise<void>;signOut:()=>Promise<void> };
const AuthCtx=createContext<AuthValue>({user:null,session:null,loading:true,accessLoading:true,isAdmin:false,access:null,readOnly:false,refreshAccess:async()=>{},signOut:async()=>{}});
export function AuthProvider({children}:{children:ReactNode}){
 const [session,setSession]=useState<Session|null>(null),[loading,setLoading]=useState(true),[isAdmin,setAdmin]=useState(false),[access,setAccess]=useState<Access|null>(null);
 // Which user the loaded access data belongs to; access is "loading" until it matches the session user.
 const [accessUserId,setAccessUserId]=useState<string|null|undefined>(undefined);
 const uid=session?.user.id??null;
 const uidRef=useRef(uid);uidRef.current=uid;
 const reqRef=useRef(0);
 async function refreshAccess(){
  const id=uidRef.current,req=++reqRef.current;
  if(!id){setAdmin(false);setAccess(null);setAccessUserId(null);return;}
  const [{data:roles},{data:a}]=await Promise.all([supabase.from('user_roles').select('role').eq('user_id',id),supabase.from('account_access').select('status,started_at,hold_reason,subscription_start,subscription_end,trial_ends_at').eq('user_id',id).maybeSingle()]);
  if(req!==reqRef.current||uidRef.current!==id)return; // stale answer
  setAdmin(roles?.some(r=>r.role==='admin')??false);setAccess(a);setAccessUserId(id);
 }
 useEffect(()=>{const {data:sub}=supabase.auth.onAuthStateChange((_e,s)=>{setSession(s);setLoading(false);});supabase.auth.getSession().then(({data})=>{setSession(data.session);setLoading(false);});return()=>sub.subscription.unsubscribe();},[]);
 useEffect(()=>{if(loading)return;void refreshAccess();const timer=window.setInterval(()=>void refreshAccess(),90000);const focus=()=>void refreshAccess();window.addEventListener('focus',focus);return()=>{clearInterval(timer);window.removeEventListener('focus',focus)};},[uid,loading]);
 useEffect(()=>{if(uid){if(claimDevice(uid)){window.location.reload();return;}void runFirstDefaults(uid).then(()=>syncSettings(uid));}else stopSettingsSync();},[uid]);
 const accessLoading=loading||accessUserId!==uid;
 return <AuthCtx.Provider value={{session,user:session?.user??null,loading,accessLoading,isAdmin:accessLoading?false:isAdmin,access:accessLoading?null:access,readOnly:!accessLoading&&!!session&&!accountEnabled(access?.status,isAdmin,access?.subscription_end,access?.trial_ends_at),refreshAccess,signOut:async()=>{await supabase.auth.signOut();}}}>{children}</AuthCtx.Provider>;
}
export function useAuth(){return useContext(AuthCtx)}
