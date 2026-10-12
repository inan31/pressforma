import { useEffect,useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
export default function ResetPassword(){const [ready,setReady]=useState(false),[pass,setPass]=useState(''),[confirm,setConfirm]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false);
 useEffect(()=>{const recovery=new URLSearchParams(window.location.hash.slice(1)).get('type')==='recovery';const {data}=supabase.auth.onAuthStateChange(e=>{if(e==='PASSWORD_RECOVERY')setReady(true);});if(recovery)supabase.auth.getSession().then(({data})=>setReady(Boolean(data.session)));return()=>data.subscription.unsubscribe();},[]);
 async function submit(e:React.FormEvent){e.preventDefault();if(pass!==confirm){toast.error('দুই পাসওয়ার্ড মিলছে না');return;}setBusy(true);const {error}=await supabase.auth.updateUser({password:pass});setBusy(false);if(error)toast.error('পাসওয়ার্ড বদলায়নি; নতুন লিংক নিন');else{setPass('');setConfirm('');setDone(true);}}
 return <main className="container max-w-md py-16 space-y-5"><h1 className="text-2xl font-bold">নতুন পাসওয়ার্ড</h1>{done?<><p>পাসওয়ার্ড পরিবর্তিত হয়েছে।</p><Button asChild><Link to="/account">আমার অ্যাকাউন্ট</Link></Button></>:ready?<form className="space-y-4" onSubmit={submit}><label className="block">নতুন পাসওয়ার্ড<Input required type="password" minLength={8} maxLength={128} autoComplete="new-password" value={pass} onChange={e=>setPass(e.target.value)}/></label><label className="block">আবার দিন<Input required type="password" minLength={8} maxLength={128} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)}/></label><Button disabled={busy}>পাসওয়ার্ড সংরক্ষণ</Button></form>:<><p>ইমেইলের পাসওয়ার্ড পুনর্নির্ধারণের লিংক দিয়ে এই পাতা খুলুন।</p><Button asChild variant="outline"><Link to="/auth">প্রবেশের পাতায় ফিরুন</Link></Button></>}</main>;
}
