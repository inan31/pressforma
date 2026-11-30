import EmailChangeBox from '@/components/account/EmailChangeBox';
import { countryLang } from "@/lib/languages";
import { useBusinessInfo, waDigits } from '@/lib/businessInfo';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Save, LockKeyhole, MessageCircle, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { accountDays } from '@/lib/admin';
import { subscriptionExpired } from '@/lib/adminRules';
import { PinSettings } from '@/components/PinGate';
import BackupBox from '@/components/account/BackupBox';
import MyPlanCard from '@/components/account/MyPlanCard';
import ContactFields, { EMPTY_CONTACT, contactFromProfile, contactToProfile, type ContactValue } from '@/components/profile/ContactFields';
import { useI18n } from '@/lib/i18n';
import { accountLang, hasManualLang } from '@/lib/accountLang';
import { GuestCredentialsCard, GuestStartCard } from '@/components/auth/GuestDialogs';
import { isGuestUser, readSavedGuestCred, updateSavedGuestPassword } from '@/lib/guestAccount';
export default function Account({ embedded = false }: { embedded?: boolean }){
 const {user,loading,isAdmin}=useAuth();const [wait,setWait]=useState(0);useEffect(()=>{if(wait<=0)return;const t=setTimeout(()=>setWait(w=>w-1),1000);return()=>clearTimeout(t);},[wait]);const {setLang}=useI18n();const [form,setForm]=useState({full_name:'',company:''}),[contact,setContact]=useState<ContactValue>(EMPTY_CONTACT),[busy,setBusy]=useState(false),[current,setCurrent]=useState(''),[next,setNext]=useState(''),[confirm,setConfirm]=useState('');
 useEffect(()=>{if(user)supabase.from('profiles').select('full_name,company,phone,phones,country,city,zip,address').eq('id',user.id).single().then(({data,error})=>{if(data){setForm({full_name:data.full_name,company:data.company});setContact(contactFromProfile(data));}if(error)toast.error('পরিচিতি লোড হয়নি');});},[user?.id]);
 if (loading && !embedded) return null;
 if (!user && !embedded) {
   return <div className="container max-w-3xl py-8"><GuestStartCard titleBn="আমার অ্যাকাউন্ট" titleEn="My Account" descBn="প্রোফাইল, ব্যাকআপ, পিন লক ও ট্রায়াল দেখতে এক ক্লিকে গেস্ট পরিচয় তৈরি করুন অথবা নিজের অ্যাকাউন্টে সাইন ইন করুন।" descEn="Create a 1-click guest account or sign in to view your profile, backups, PIN locks, and trial status." /></div>;
 }
 const savedGuest = user && isGuestUser(user) ? readSavedGuestCred() : null;
 const matchingGuest = savedGuest && user?.email && savedGuest.email.toLowerCase() === user.email.toLowerCase() ? savedGuest : null;
 async function save(e:React.FormEvent){e.preventDefault();if(!user)return;const c=contactToProfile(contact);const s=(n:number)=>z.string().max(n);const valid=z.object({full_name:z.string().trim().max(200),company:s(300),phone:s(50),country:s(80),city:s(80),zip:s(20),address:s(2000)}).safeParse({full_name:form.full_name.trim(),company:form.company.trim(),phone:c.phone,country:c.country,city:c.city,zip:c.zip,address:c.address});if(!valid.success){toast.error('কোনো ঘরের লেখা খুব লম্বা');return;}setBusy(true);const {error}=await supabase.from('profiles').update({...valid.data,phones:c.phones}).eq('id',user.id);if(!error){const {data:r}=await supabase.rpc('set_my_region');const cl=countryLang(c.country);const l=hasManualLang()?null:cl?cl:accountLang(typeof r==='string'?r:null,false);if(l)setLang(l);}setBusy(false);toast[error?'error':'success'](error?(error.message?.includes('PHONE_TAKEN')?'এই মোবাইল নম্বরে অন্য একটি অ্যাকাউন্ট আছে':'সংরক্ষণ হয়নি'):'পরিচিতি সংরক্ষিত');}
 async function password(e:React.FormEvent){e.preventDefault();if(!user?.email)return;if(next.length<8){toast.error('নতুন পাসওয়ার্ড অন্তত ৮ অক্ষরের দিন');return;}if(next!==confirm){toast.error('দুইবার দেওয়া নতুন পাসওয়ার্ড মিলছে না');return;}setBusy(true);const verified=await supabase.auth.signInWithPassword({email:user.email,password:current});if(verified.error){setBusy(false);toast.error('বর্তমান পাসওয়ার্ড ভুল');return;}let {error}=await supabase.auth.updateUser({password:next,current_password:current} as never);if(error&&/current_password|unknown|unexpected/i.test(error.message))({error}=await supabase.auth.updateUser({password:next}));setBusy(false);if(error)toast.error(/same|different/i.test(error.message)?'নতুন পাসওয়ার্ড আগেরটা থেকে আলাদা দিন':'পাসওয়ার্ড বদলায়নি: '+error.message);else{updateSavedGuestPassword(user.email,next);setCurrent('');setNext('');setConfirm('');toast.success('পাসওয়ার্ড বদলানো হয়েছে');void (supabase as any).rpc('log_password_change');}}
 return <div className={embedded ? "max-w-3xl space-y-8" : "container max-w-3xl py-8 space-y-8"}><header><p className="text-sm text-primary">PressForma</p><h1 className="text-3xl font-bold mt-1">আমার অ্যাকাউন্ট</h1></header>
 <MyPlanCard/>
 {matchingGuest && <GuestCredentialsCard cred={matchingGuest} compact />}
 {isAdmin&&!embedded&&<Button asChild><Link to="/badmin"><ShieldCheck/>প্রশাসনিক পাতা</Link></Button>}
 <form onSubmit={save} className="space-y-4"><h2 className="text-xl font-bold">আপনার পরিচিতি</h2><div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1 block"><span className="text-sm font-semibold">নাম</span><Input required maxLength={200} value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})} data-no-tx/></label><label className="space-y-1 block"><span className="text-sm font-semibold">প্রতিষ্ঠানের নাম</span><Input maxLength={300} value={form.company} onChange={e=>setForm({...form,company:e.target.value})} data-no-tx/></label></div><div className="space-y-2"><span className="block text-sm font-semibold">ইমেইল</span><div className="flex flex-wrap items-center gap-2"><Input readOnly value={user?.email||''} className="max-w-sm bg-muted font-semibold" data-no-tx/>{user&&(user.email_confirmed_at?<span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-xs font-bold text-success">✓ যাচাই হয়েছে</span>:<><span className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2 py-0.5 text-xs font-bold text-destructive">✕ যাচাই হয়নি</span><Button type="button" size="sm" variant="outline" className="h-8 px-2 text-xs" disabled={wait>0} onClick={async()=>{const {error}=await supabase.auth.resend({type:'signup',email:user.email!,options:{emailRedirectTo:`${window.location.origin}/verified`}});if(error)toast.error('পাঠানো যায়নি, একটু পরে চেষ্টা করুন');else{setWait(60);toast.success('ইমেইলে লিংক পাঠানো হয়েছে (Spam ফোল্ডারও দেখুন)');}}}>{wait>0?`আবার পাঠান (${wait}s)`:'যাচাই করুন'}</Button></>)}</div>{user&&<EmailChangeBox email={user.email||''} pending={(user as any).new_email||null}/>}</div><ContactFields value={contact} onChange={setContact} /><Button disabled={busy}><Save/>সংরক্ষণ করুন</Button></form>
 <form onSubmit={password} className="space-y-4 rounded-2xl border-[3px] border-primary/50 bg-card p-4"><h2 className="text-xl font-bold">প্রেসফর্মা অ্যাকাউন্ট পাসওয়ার্ড পরিবর্তন</h2><p className="text-sm text-muted-foreground">বর্তমান পাসওয়ার্ড মনে না থাকলে লগ আউট করে লগইন পাতায় "পাসওয়ার্ড ভুলে গেছেন?" চাপুন।</p>{[['বর্তমান পাসওয়ার্ড',current,setCurrent],['নতুন পাসওয়ার্ড',next,setNext],['নতুন পাসওয়ার্ড আবার দিন',confirm,setConfirm]].map(([label,value,setter],i)=><label className="block space-y-1" key={String(label)}><span className="text-sm">{String(label)}</span><Input type="password" required minLength={i?8:1} maxLength={128} autoComplete={i?'new-password':'current-password'} value={String(value)} onChange={e=>(setter as (v:string)=>void)(e.target.value)}/></label>)}<Button disabled={busy} variant="outline"><LockKeyhole/>পাসওয়ার্ড বদলান</Button></form>{!embedded && <PinSettings />}{!embedded && <BackupBox />}</div>;
}
