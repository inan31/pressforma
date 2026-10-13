import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
const profile = z.object({ full_name:z.string().trim().min(1).max(200),company:z.string().max(300).default(''),phone:z.string().max(50).default(''),address:z.string().max(2000).default(''),phones:z.array(z.object({label:z.string().max(40).default(''),number:z.string().trim().min(1).max(50)})).max(10).default([]) });
const notes = z.object({note:z.string().max(10000).default(''),payment_note:z.string().max(10000).default('')});
const request = z.discriminatedUnion('action',[
 z.object({action:z.literal('list'),page:z.number().int().min(1).default(1),search:z.string().max(200).default(''),filter:z.enum(['all','new','expired','soon','unpaid','hold','none']).default('all'),sort:z.enum(['newest','oldest','ending','name']).default('newest')}),
 z.object({action:z.literal('extend'),id:z.string().uuid(),days:z.number().int().min(1).max(3660),amount:z.number().min(0).max(100000000).default(0),note:z.string().max(1000).default('')}),
 z.object({action:z.literal('payments'),id:z.string().uuid()}),
 z.object({action:z.literal('detail'),id:z.string().uuid()}),
 z.object({action:z.literal('create'),email:z.string().email().max(254),password:z.string().min(8).max(128),profile,notes}),
 z.object({action:z.literal('update'),id:z.string().uuid(),profile,notes,started_at:z.string().datetime(),subscription_start:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null),subscription_end:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null)}),
 z.object({action:z.literal('status'),id:z.string().uuid(),status:z.enum(['active','hold']),reason:z.string().max(2000).default('')}),
 z.object({action:z.literal('work'),id:z.string().uuid(),table:z.enum(['job_quotations','custom_quotations','gang_layouts','magazine_plans','shop_orders','parties','party_notes','notes','note_folders','note_groups','shop_tasks']),page:z.number().int().min(1).default(1)}),
 z.object({action:z.literal('media'),id:z.string().uuid(),bucket:z.enum(['note-images','note-audio','order-files','quotation-files','quick-media']),path:z.string().min(1).max(2048)}),
 z.object({action:z.literal('audit'),page:z.number().int().min(1).default(1)}),
 z.object({action:z.literal('reset-link'),id:z.string().uuid(),origin:z.string().url()}),
 z.object({action:z.literal('export'),id:z.string().uuid()})
]);
function json(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers:{...corsHeaders,'Content-Type':'application/json'}})}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});
 if(req.method!=='POST')return json({error:'অনুমোদিত অনুরোধ নয়'},405);
 try{
 const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),anon=Deno.env.get('SUPABASE_ANON_KEY');
 if(!url||!key||!anon)return json({error:'সেবা প্রস্তুত নয়'},503);
 const header=req.headers.get('Authorization');if(!header?.startsWith('Bearer '))return json({error:'প্রবেশ করুন'},401);
 const auth=createClient(url,anon,{global:{headers:{Authorization:header}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await auth.auth.getUser();if(authError||!user)return json({error:'প্রবেশের মেয়াদ শেষ'},401);
 const {data:allowed,error:roleError}=await auth.rpc('has_role',{_user_id:user.id,_role:'admin'});if(roleError||!allowed)return json({error:'প্রশাসকের অনুমতি প্রয়োজন'},403);
 const parsed=request.safeParse(await req.json());if(!parsed.success)return json({error:'তথ্য সঠিকভাবে পূরণ করুন'},400);
 const p=parsed.data;
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const checked=<T>(r:{data:T,error:unknown})=>{if(r.error)throw new Error('তথ্য সংরক্ষণ বা পড়া যায়নি');return r.data};
 async function audit(action:string,target:string,details:unknown={}){checked(await db.from('admin_audit').insert({actor_id:user.id,target_id:target,action,details}));}
 if(p.action==='list'){
 const today=new Date().toISOString().slice(0,10);const DAY=86400000;
 const st=(end:string|null)=>!end?'none':end<today?'expired':(Date.parse(end)-Date.parse(today))<=7*DAY?'soon':'active';
 const profs=checked(await db.from('profiles').select('*').order('created_at',{ascending:false}).limit(10000));
 const access=checked(await db.from('account_access').select('*').limit(10000));
 const pays=checked(await db.from('subscription_payments').select('user_id,paid_on,amount').limit(50000));
 const lastPay=new Map<string,string>();for(const x of pays){if((lastPay.get(x.user_id)||'')<x.paid_on)lastPay.set(x.user_id,x.paid_on)}
 const month=today.slice(0,7);
 let rows=profs.map(x=>{const a=access.find(y=>y.user_id===x.id);return {...x,access:a,sub_state:st(a?.subscription_end??null),last_paid:lastPay.get(x.id)||null}});
 const isNew=(r:{created_at:string})=>Date.now()-Date.parse(r.created_at)<=30*DAY;
 const unpaid=(r:typeof rows[number])=>r.sub_state==='none'||(r.sub_state==='expired'&&!(r.last_paid&&r.last_paid>=(r.access?.subscription_end||'')));
 const summary={total:rows.length,active:rows.filter(r=>r.access?.status==='active'&&r.sub_state!=='expired').length,expired:rows.filter(r=>r.sub_state==='expired').length,soon:rows.filter(r=>r.sub_state==='soon').length,new_month:rows.filter(r=>r.created_at.slice(0,7)===month).length,paid_month:pays.filter(x=>x.paid_on.slice(0,7)===month).reduce((n,x)=>n+Number(x.amount),0)};
 if(p.search){const q=p.search.toLowerCase();rows=rows.filter(r=>[r.full_name,r.company,r.email,r.phone,...((r.phones||[]) as {number:string}[]).map(n=>n.number)].some(v=>String(v||'').toLowerCase().includes(q)));}
 const f=p.filter;rows=rows.filter(r=>f==='all'||(f==='new'&&isNew(r))||(f==='hold'&&r.access?.status==='hold')||(f==='unpaid'&&unpaid(r))||r.sub_state===f);
 if(p.sort==='oldest')rows.reverse();if(p.sort==='name')rows.sort((x,y)=>(x.full_name||x.email).localeCompare(y.full_name||y.email));
 if(p.sort==='ending')rows.sort((x,y)=>(x.access?.subscription_end||'9999').localeCompare(y.access?.subscription_end||'9999'));
 return json({rows:rows.slice((p.page-1)*25,p.page*25),total:rows.length,summary});
 }
 if(p.action==='create'){
 const {data,error}=await db.auth.admin.createUser({email:p.email.toLowerCase(),password:p.password,email_confirm:true,user_metadata:{full_name:p.profile.full_name}});
 if(error||!data.user)return json({error:error?.message?.includes('already')?'এই ইমেইলে অ্যাকাউন্ট আছে':'অ্যাকাউন্ট তৈরি হয়নি; ইমেইল ও পাসওয়ার্ড যাচাই করুন'},400);
 const id=data.user.id;
 try{checked(await db.from('profiles').update({...p.profile,phone:p.profile.phones[0]?.number??p.profile.phone}).eq('id',id).select('id').single());checked(await db.from('admin_customer_notes').upsert({user_id:id,...p.notes}));await audit('user_created',id);return json({id,email:data.user.email});}
 catch{await db.from('account_access').update({status:'hold',hold_reason:'পরিচিতি অসম্পূর্ণ'}).eq('user_id',id);return json({error:'অ্যাকাউন্ট তৈরি হয়েছে, কিন্তু পরিচিতি অসম্পূর্ণ। তালিকা থেকে সম্পাদনা করে চালু করুন।',id},409);}
 }
 if(p.action==='audit'){const r=await db.from('admin_audit').select('*',{count:'exact'}).order('created_at',{ascending:false}).range((p.page-1)*50,p.page*50-1);return json({rows:checked(r),total:r.count});}
 const target=checked(await db.from('profiles').select('*').eq('id',p.id).single());
 if(p.action==='detail'){
 const access=checked(await db.from('account_access').select('*').eq('user_id',p.id).single());const n=checked(await db.from('admin_customer_notes').select('note,payment_note').eq('user_id',p.id).maybeSingle());const {data}=await db.auth.admin.getUserById(p.id);
 return json({...target,access,...n,last_sign_in_at:data.user?.last_sign_in_at});
 }
 if(p.action==='payments'){return json({rows:checked(await db.from('subscription_payments').select('*').eq('user_id',p.id).order('paid_on',{ascending:false}).order('created_at',{ascending:false}))});}
 if(p.action==='extend'){
 const a=checked(await db.from('account_access').select('subscription_end,subscription_start').eq('user_id',p.id).single());const today=new Date().toISOString().slice(0,10);
 const base=a.subscription_end&&a.subscription_end>=today?a.subscription_end:today;const end=new Date(Date.parse(base+'T00:00:00Z')+p.days*86400000).toISOString().slice(0,10);
 checked(await db.from('account_access').update({subscription_end:end,subscription_start:a.subscription_end&&a.subscription_end>=today?(a.subscription_start||today):today,updated_at:new Date().toISOString()}).eq('user_id',p.id));
 checked(await db.from('subscription_payments').insert({user_id:p.id,paid_on:today,amount:p.amount,days_added:p.days,new_end:end,note:p.note,created_by:user.id}));
 await audit('subscription_extended',p.id,{days:p.days,amount:p.amount,new_end:end});return json({ok:true,end});}
 if(p.action==='update'){checked(await db.from('profiles').update({...p.profile,phone:p.profile.phones[0]?.number??p.profile.phone,updated_at:new Date().toISOString()}).eq('id',p.id));checked(await db.from('admin_customer_notes').upsert({user_id:p.id,...p.notes}));checked(await db.from('account_access').update({started_at:p.started_at,subscription_start:p.subscription_start,subscription_end:p.subscription_end,updated_at:new Date().toISOString()}).eq('user_id',p.id));await audit('profile_updated',p.id);return json({ok:true});}
 if(p.action==='status'){
 const {data:roles}=await db.from('user_roles').select('role').eq('user_id',p.id);if(roles?.some(r=>r.role==='admin'))return json({error:'প্রশাসকের অ্যাকাউন্ট হোল্ড করা যাবে না'},400);
 checked(await db.from('account_access').update({status:p.status,hold_reason:p.status==='hold'?p.reason:'',updated_at:new Date().toISOString()}).eq('user_id',p.id));await audit('account_'+p.status,p.id);return json({ok:true});}
 if(p.action==='work'){const r=await db.from(p.table).select('*',{count:'exact'}).eq('user_id',p.id).order('created_at',{ascending:false}).range((p.page-1)*25,p.page*25-1);return json({rows:checked(r),total:r.count});}
 if(p.action==='media'){
 // A requested private object must belong to the selected customer, not just be a valid bucket/path.
 const owns=checked(await auth.rpc('admin_customer_owns_media',{_user:p.id,_bucket:p.bucket,_path:p.path}));
 if(!owns)return json({error:'এই গ্রাহকের ফাইল নয়'},403);
 const signed=checked(await db.storage.from(p.bucket).createSignedUrl(p.path,300));return json({url:signed.signedUrl});
 }
 if(p.action==='reset-link'){
 const origin=new URL(p.origin).origin;const allowedOrigins=new Set(['https://id-preview--51c87f9c-7895-44de-832d-f85c33c3efdd.lovable.app',Deno.env.get('SITE_URL')].filter(Boolean));if(!allowedOrigins.has(origin))return json({error:'অবৈধ ফেরার ঠিকানা'},400);
 const {error}=await auth.auth.resetPasswordForEmail(target.email,{redirectTo:origin+'/reset-password'});if(error)return json({error:'লিংক পাঠানো যায়নি; কিছুক্ষণ পরে চেষ্টা করুন'},400);await audit('password_reset_requested',p.id);return json({ok:true});
 }
 if(p.action==='export'){
  const tables=['job_quotations','custom_quotations','gang_layouts','magazine_plans','shop_orders','shop_tasks','parties','party_notes','party_bills','order_payments','notes','note_folders','note_groups'] as const;
  const data:Record<string,unknown>={};
  for(const t of tables){data[t]=checked(await db.from(t).select('*').eq('user_id',p.id).order('created_at',{ascending:false}));}
  await audit('customer_data_exported',p.id);
  return json({exported_at:new Date().toISOString(),customer:target,...data});
 }
 return json({error:'অনুরোধ সঠিক নয়'},400);
 }catch{return json({error:'অনুরোধ সম্পন্ন হয়নি। আবার চেষ্টা করুন।'},500)}
});
