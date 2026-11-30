import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { runFirstDefaults, runGuestDefaults } from '@/lib/defaults';
import { claimDevice } from '@/lib/deviceOwner';
import { syncSettings, stopSettingsSync } from '@/lib/settingsSync';
import { marketAllowed } from "@/lib/recycleRules";
import { accountEnabled } from '@/lib/adminRules';
type Access = { status: string; started_at: string; hold_reason: string; subscription_start?: string|null; subscription_end?: string|null; trial_ends_at?: string|null; trial_starts_at?: string|null; plan_scope?: string; app_full?: boolean; addon_market?: boolean; trial_grace?: boolean };
type AuthValue = { marketOk:boolean; user:User|null;session:Session|null;loading:boolean;accessLoading:boolean;isAdmin:boolean;access:Access|null;readOnly:boolean;refreshAccess:()=>Promise<void>;signOut:()=>Promise<void> };
const AuthCtx=createContext<AuthValue>({marketOk:false,user:null,session:null,loading:true,accessLoading:true,isAdmin:false,access:null,readOnly:false,refreshAccess:async()=>{},signOut:async()=>{}});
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
  const CK='pf-access-cache:'+id;
  let res;
  try{res=await Promise.all([supabase.from('user_roles').select('role').eq('user_id',id),supabase.from('account_access').select('status,started_at,hold_reason,subscription_start,subscription_end,trial_ends_at,trial_starts_at,plan_scope,app_full,addon_market').eq('user_id',id).maybeSingle(),(supabase as any).rpc('my_trial_grace')]);}catch{res=null;}
  if(req!==reqRef.current||uidRef.current!==id)return; // stale answer
  const failed=!res||!!res[0].error||!!res[1].error;
  if(failed){
   // No internet / server unreachable: use the last known access so paid users keep working;
   // dates (subscription_end, trial_ends_at) are still checked against the phone clock.
   try{const c=JSON.parse(localStorage.getItem(CK)||'null');if(c){setAdmin(!!c.admin);setAccess(c.access);setAccessUserId(id);return;}}catch{/* ignore */}
   if(accessUserId!==id){setAdmin(false);setAccess(null);setAccessUserId(id);}
   return;
  }
  const admin=res![0].data?.some(r=>r.role==='admin')??false,a=res![1].data?{...res![1].data,trial_grace:res![2]?.data===true}:null;
  try{localStorage.setItem(CK,JSON.stringify({admin,access:a}));}catch{/* ignore */}
  setAdmin(admin);setAccess(a);setAccessUserId(id);
 }
 useEffect(()=>{const {data:sub}=supabase.auth.onAuthStateChange((_e,s)=>{setSession(s);setLoading(false);});supabase.auth.getSession().then(({data})=>{setSession(data.session);setLoading(false);});return()=>sub.subscription.unsubscribe();},[]);
 useEffect(()=>{if(loading)return;void refreshAccess();const timer=window.setInterval(()=>void refreshAccess(),90000);const focus=()=>void refreshAccess();window.addEventListener('focus',focus);return()=>{clearInterval(timer);window.removeEventListener('focus',focus)};},[uid,loading]);
 useEffect(()=>{if(loading)return;let alive=true;if(uid){if(claimDevice(uid)){window.location.reload();return;}void runFirstDefaults(uid).then(()=>syncSettings(uid));}else{stopSettingsSync();void runGuestDefaults(()=>alive);}return()=>{alive=false;};},[uid,loading]);
 const accessLoading=loading||accessUserId!==uid;
 const trialEnd=access?.trial_grace?'9999-12-31T00:00:00Z':access?.trial_starts_at&&Date.parse(access.trial_starts_at)>Date.now()?null:access?.trial_ends_at;
 return <AuthCtx.Provider value={{session,user:session?.user??null,loading,accessLoading,isAdmin:accessLoading?false:isAdmin,access:accessLoading?null:access,readOnly:!accessLoading&&!!session&&!(isAdmin||(access?.app_full!==false&&accountEnabled(access?.status,false,access?.subscription_end,trialEnd))),marketOk:!accessLoading&&!!session&&marketAllowed(isAdmin,access?.addon_market,accountEnabled(access?.status,isAdmin,access?.subscription_end,trialEnd)),refreshAccess,signOut:async()=>{try{await (supabase as any).rpc('lock_app_areas');}catch{/* ignore */}await supabase.auth.signOut();}}}>{children}</AuthCtx.Provider>;
}
export function useAuth(){return useContext(AuthCtx)}
