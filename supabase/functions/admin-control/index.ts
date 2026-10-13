import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
const profile = z.object({ full_name:z.string().trim().min(1).max(200),company:z.string().max(300).default(''),phone:z.string().max(50).default(''),address:z.string().max(2000).default('') });
const notes = z.object({note:z.string().max(10000).default(''),payment_note:z.string().max(10000).default('')});
const request = z.discriminatedUnion('action',[
 z.object({action:z.literal('list'),page:z.number().int().min(1).default(1),search:z.string().max(200).default('')}),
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
 let q=db.from('profiles').select('*',{count:'exact'}).order('created_at',{ascending:false});
 if(p.search){const safe=p.search.replace(/[%_,().]/g,'');q=q.or(`full_name.ilike.%${safe}%,company.ilike.%${safe}%,email.ilike.%${safe}%,phone.ilike.%${safe}%`);}
 const r=await q.range((p.page-1)*25,p.page*25-1);const rows=checked(r);const ids=rows.map(x=>x.id);
 const access=ids.length?checked(await db.from('account_access').select('*').in('user_id',ids)):[];
 return json({rows:rows.map(x=>({...x,access:access.find(a=>a.user_id===x.id)})),total:r.count});
 }
 if(p.action==='create'){
 const {data,error}=await db.auth.admin.createUser({email:p.email.toLowerCase(),password:p.password,email_confirm:true,user_metadata:{full_name:p.profile.full_name}});
 if(error||!data.user)return json({error:error?.message?.includes('already')?'এই ইমেইলে অ্যাকাউন্ট আছে':'অ্যাকাউন্ট তৈরি হয়নি; ইমেইল ও পাসওয়ার্ড যাচাই করুন'},400);
 const id=data.user.id;
 try{checked(await db.from('profiles').update(p.profile).eq('id',id).select('id').single());checked(await db.from('admin_customer_notes').upsert({user_id:id,...p.notes}));await audit('user_created',id);return json({id,email:data.user.email});}
 catch{await db.from('account_access').update({status:'hold',hold_reason:'পরিচিতি অসম্পূর্ণ'}).eq('user_id',id);return json({error:'অ্যাকাউন্ট তৈরি হয়েছে, কিন্তু পরিচিতি অসম্পূর্ণ। তালিকা থেকে সম্পাদনা করে চালু করুন।',id},409);}
 }
 if(p.action==='audit'){const r=await db.from('admin_audit').select('*',{count:'exact'}).order('created_at',{ascending:false}).range((p.page-1)*50,p.page*50-1);return json({rows:checked(r),total:r.count});}
 const target=checked(await db.from('profiles').select('*').eq('id',p.id).single());
 if(p.action==='detail'){
 const access=checked(await db.from('account_access').select('*').eq('user_id',p.id).single());const n=checked(await db.from('admin_customer_notes').select('note,payment_note').eq('user_id',p.id).maybeSingle());const {data}=await db.auth.admin.getUserById(p.id);
 return json({...target,access,...n,last_sign_in_at:data.user?.last_sign_in_at});
 }
 if(p.action==='update'){checked(await db.from('profiles').update({...p.profile,updated_at:new Date().toISOString()}).eq('id',p.id));checked(await db.from('admin_customer_notes').upsert({user_id:p.id,...p.notes}));checked(await db.from('account_access').update({started_at:p.started_at,subscription_start:p.subscription_start,subscription_end:p.subscription_end,updated_at:new Date().toISOString()}).eq('user_id',p.id));await audit('profile_updated',p.id);return json({ok:true});}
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
