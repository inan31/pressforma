import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
const profile = z.object({ full_name:z.string().trim().min(1).max(200),company:z.string().max(300).default(''),phone:z.string().max(50).default(''),address:z.string().max(2000).default(''),city:z.string().max(80).default(''),zip:z.string().max(20).default(''),country:z.string().max(80).default(''),phones:z.array(z.object({label:z.string().max(40).default(''),number:z.string().trim().min(1).max(50)})).max(10).default([]) });
const notes = z.object({note:z.string().max(10000).default(''),payment_note:z.string().max(10000).default(''),has_arrears:z.boolean().default(false),arrears_note:z.string().max(2000).default('')});
const request = z.discriminatedUnion('action',[
 z.object({action:z.literal('list'),page:z.number().int().min(1).default(1),search:z.string().max(200).default(''),filter:z.enum(['all','new','unverified','trial','trial_over','admins','active','expired','soon','unpaid','arrears','no_payment','hold','none']).default('all'),region:z.enum(['all','bd','intl']).default('all'),scope:z.enum(['members','applicants']).default('members'),sort:z.enum(['newest','oldest','ending','name','custom']).default('newest')}),
 z.object({action:z.literal('extend'),request_id:z.string().uuid(),id:z.string().uuid(),days:z.number().int().min(1).max(3660),amount:z.number().min(0).max(100000000).default(0),note:z.string().max(1000).default('')}),
 z.object({action:z.literal('payments'),id:z.string().uuid()}),
 z.object({action:z.literal('detail'),id:z.string().uuid()}),
 z.object({action:z.literal('create'),email:z.string().email().max(254),password:z.string().min(8).max(128),profile,notes}),
 z.object({action:z.literal('update'),id:z.string().uuid(),profile,notes,started_at:z.string().datetime(),subscription_start:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null),subscription_end:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null)}),
 z.object({action:z.literal('status'),id:z.string().uuid(),status:z.enum(['active','hold']),reason:z.string().max(2000).default('')}),
 z.object({action:z.literal('work'),id:z.string().uuid(),table:z.enum(['job_quotations','custom_quotations','gang_layouts','magazine_plans','digital_jobs','shop_orders','parties','party_notes','notes','note_folders','note_groups','shop_tasks']),page:z.number().int().min(1).default(1)}),
 z.object({action:z.literal('media'),id:z.string().uuid(),bucket:z.enum(['note-images','note-audio','work-videos','order-files','quotation-files','quick-media']),path:z.string().min(1).max(2048)}),
 z.object({action:z.literal('reset-sms'),id:z.string().uuid(),origin:z.string().url()}),
 z.object({action:z.literal('audit'),page:z.number().int().min(1).default(1)}),
 z.object({action:z.literal('reset-link'),id:z.string().uuid(),origin:z.string().url()}),
 z.object({action:z.literal('recovery-link'),id:z.string().uuid(),origin:z.string().url()}),
 z.object({action:z.literal('notes-tree'),id:z.string().uuid()}),
 z.object({action:z.literal('set-password'),id:z.string().uuid(),password:z.string().min(8).max(128)}),
 z.object({action:z.literal('backup-data'),id:z.string().uuid(),tables:z.array(z.enum(['note_groups','note_folders','notes','parties','party_notes','party_bills','shop_orders','shop_tasks','order_payments','custom_quotations'])).min(1).max(10)}),
 z.object({action:z.literal('backup-links'),id:z.string().uuid(),refs:z.array(z.object({bucket:z.enum(['note-images','note-audio','work-videos','order-files']),path:z.string().min(1).max(2048)})).max(200)}),
 z.object({action:z.literal('delete-member'),id:z.string().uuid(),email:z.string().max(254),pin:z.string().max(8).default('')}),
 z.object({action:z.literal('log-add'),id:z.string().uuid(),day:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),amount:z.number().min(0).max(100000000).default(0),note:z.string().trim().max(2000).default(''),images:z.array(z.string().min(1).max(2048)).max(10).default([])}),
 z.object({action:z.literal('delete-applicant'),id:z.string().uuid()}),
 z.object({action:z.literal('admins')}),
 z.object({action:z.literal('phone-code'),phone:z.string().min(6).max(30)}),
 z.object({action:z.literal('sms-log')}),
 z.object({action:z.literal('log-delete'),id:z.string().uuid(),entry:z.string().uuid()}),
 z.object({action:z.literal('set-email'),id:z.string().uuid(),email:z.string().trim().email().max(254)})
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
 return json(checked(await auth.rpc('admin_members_list',{p_search:p.search,p_filter:p.filter,p_sort:p.sort,p_page:p.page,p_region:p.region,p_scope:p.scope})));
 }
const keys=(a:string[])=>[...new Set(a.map(x=>x.replace(/\D/g,'').slice(-10)).filter(x=>x.length>=7))];
 const taken=async(nums:string[],email:string|null,self:string|null)=>{const ks=keys(nums);
 if(email){const {data:e}=await db.from('profiles').select('id,full_name,email').ilike('email',email).limit(1);const r=(e??[]).find((x:any)=>x.id!==self);if(r)return `এই ইমেইলে আগে থেকেই একটি অ্যাকাউন্ট আছে: ${r.full_name||r.email}`;}
 if(!ks.length)return null;const {data:ps}=await db.from('profiles').select('id,full_name,email,phone,phones');
 for(const r of (ps??[]) as any[]){if(r.id===self)continue;const mine=keys([r.phone??'',...(Array.isArray(r.phones)?r.phones.map((x:any)=>x?.number??''):[])]);if(mine.some(k=>ks.includes(k)))return `এই মোবাইল নম্বরে আগে থেকেই একটি অ্যাকাউন্ট আছে: ${r.full_name||r.email}`;}
 const {data:ss}=await db.from('intl_signups').select('user_id,full_name,email,phone');for(const r of (ss??[]) as any[]){if(r.user_id===self)continue;if(keys([r.phone??'']).some(k=>ks.includes(k)))return `এই মোবাইল নম্বরে সদস্য-আবেদন আছে: ${r.full_name||r.email}`;}
 return null;};
 if(p.action==='create'){
 const dup=await taken([p.profile.phone,...p.profile.phones.map(x=>x.number)],p.email.toLowerCase(),null);if(dup)return json({error:dup},409);
 const {data,error}=await db.auth.admin.createUser({email:p.email.toLowerCase(),password:p.password,email_confirm:true,user_metadata:{full_name:p.profile.full_name},app_metadata:{admin_created:true}});
 if(error||!data.user)return json({error:error?.message?.includes('already')?'এই ইমেইলে অ্যাকাউন্ট আছে':'অ্যাকাউন্ট তৈরি হয়নি; ইমেইল ও পাসওয়ার্ড যাচাই করুন'},400);
 const id=data.user.id;
 // Admin-added members are never sign-up applicants: drop any applicant row and keep the account working.
 await db.from('intl_signups').delete().eq('user_id',id);
 await db.from('account_access').update({status:'active',hold_reason:''}).eq('user_id',id).ilike('hold_reason','Self registration%');
 try{checked(await db.from('profiles').update({...p.profile,phone:p.profile.phones[0]?.number??p.profile.phone}).eq('id',id).select('id').single());checked(await db.from('admin_customer_notes').upsert({user_id:id,...p.notes}));await audit('user_created',id);return json({id,email:data.user.email});}
 catch{await db.from('account_access').update({status:'hold',hold_reason:'পরিচিতি অসম্পূর্ণ'}).eq('user_id',id);return json({error:'অ্যাকাউন্ট তৈরি হয়েছে, কিন্তু পরিচিতি অসম্পূর্ণ। তালিকা থেকে সম্পাদনা করে চালু করুন।',id},409);}
 }
 if(p.action==='audit'){const r=await db.from('admin_audit').select('*',{count:'exact'}).order('created_at',{ascending:false}).range((p.page-1)*50,p.page*50-1);return json({rows:checked(r),total:r.count});}
 if(p.action==='sms-log'){
 const rows=checked(await db.from('sms_log').select('*').order('created_at',{ascending:false}).limit(30));
 const tk=Deno.env.get('TELNYX_API_KEY');
 if(tk)for(const r of rows as any[]){if(!r.message_id||['delivered','delivery_failed','sending_failed','delivery_unconfirmed'].includes(r.delivery))continue;
  try{const j=await (await fetch(`https://api.telnyx.com/v2/messages/${encodeURIComponent(r.message_id)}`,{headers:{Authorization:`Bearer ${tk}`}})).json();const to=j?.data?.to?.[0];const st=String(to?.status??'');const er=j?.data?.errors?.[0];
  if(st){r.delivery=st;if(er){r.reason=String(er.code??r.reason);r.detail=String(er.title??er.detail??'').slice(0,400);}await db.from('sms_log').update({delivery:st,reason:r.reason,detail:r.detail}).eq('id',r.id);}}catch{/* keep old */}}
 return json({rows});
 }
 if(p.action==='phone-code'){
 const d=p.phone.replace(/\D/g,'');if(d.length<7)return json({error:'সঠিক মোবাইল নম্বর দিন'},400);const k=d.slice(-10);
 const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1_000_000).padStart(6,'0');
 const enc=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).map(b=>b.toString(16).padStart(2,'0')).join('');
 const h=await enc(`${k}:${code}`);const exp=new Date(Date.now()+30*60_000).toISOString();
 checked(await db.from('phone_otps').insert(['signup','verify','reset'].map(purpose=>({phone_key:k,purpose,code_hash:h,expires_at:exp,ip:'admin',provider:'manual'}))));
 await audit('phone_code_manual',user.id,{phone:p.phone});return json({code});
 }
 if(p.action==='admins'){const roles=checked(await db.from('user_roles').select('user_id,created_at').eq('role','admin'));const ids=roles.map((r:any)=>r.user_id);const ps=ids.length?checked(await db.from('profiles').select('id,full_name,email,phone,company').in('id',ids)):[];const au=ids.length?checked(await db.from('admin_audit').select('actor_id,target_id,created_at').eq('action','admin_granted').in('target_id',ids).order('created_at',{ascending:false})):[];const actorIds=[...new Set(au.map((a:any)=>a.actor_id))];const an=actorIds.length?checked(await db.from('profiles').select('id,full_name,email').in('id',actorIds)):[];const nm=new Map(an.map((x:any)=>[x.id,x.full_name||x.email]));return json({rows:roles.map((r:any)=>{const pr=ps.find((x:any)=>x.id===r.user_id)||{};const g=au.find((a:any)=>a.target_id===r.user_id);return {id:r.user_id,name:(pr as any).full_name||(pr as any).email||'সদস্য',email:(pr as any).email||'',phone:(pr as any).phone||'',company:(pr as any).company||'',since:g?.created_at||r.created_at,by:g?nm.get(g.actor_id)||'':''};}),me:user.id});}
 const target=checked(await db.from('profiles').select('*').eq('id',p.id).single());
 if(p.action==='device-delete'){checked(await db.from('user_devices').delete().eq('user_id',p.id).eq('device_id',String(p.device)));await audit('device_removed',p.id,{device:p.device});return json({ok:true});}
 if(p.action==='device-prune'){checked(await db.from('user_devices').delete().eq('user_id',p.id).lt('last_seen',new Date(Date.now()-30*86400000).toISOString()));await audit('devices_pruned',p.id);return json({ok:true});}
 if(p.action==='detail'){
 const access=checked(await db.from('account_access').select('*').eq('user_id',p.id).single());const n=checked(await db.from('admin_customer_notes').select('note,payment_note,has_arrears,arrears_note').eq('user_id',p.id).maybeSingle());const {data}=await db.auth.admin.getUserById(p.id);
 return json({...target,access,...n,last_sign_in_at:data.user?.last_sign_in_at});
 }
  if(p.action==='log-add'){const imgs=Array.isArray(p.images)?p.images.filter((x:unknown)=>typeof x==='string'&&x.startsWith(p.id+'/')).slice(0,10):[];if(!p.amount&&!p.note&&!imgs.length)return json({error:'কী হলো লিখুন বা ছবি দিন'},400);checked(await db.from('subscription_payments').insert({user_id:p.id,paid_on:p.day,amount:p.amount||0,note:p.note||'',images:imgs,days_added:0,created_by:user.id}));await audit('daily_log_added',p.id,{day:p.day,amount:p.amount});return json({ok:true});}
  if(p.action==='log-delete'){checked(await db.from('subscription_payments').delete().eq('id',p.entry).eq('user_id',p.id));await audit('daily_log_deleted',p.id,{entry:p.entry});return json({ok:true});}
  if(p.action==='payments'){return json({rows:checked(await db.from('subscription_payments').select('*').eq('user_id',p.id).order('paid_on',{ascending:false}).order('created_at',{ascending:false}))});}
 if(p.action==='extend'){
 return json(checked(await auth.rpc('admin_extend_membership',{p_user:p.id,p_days:p.days,p_amount:p.amount,p_note:p.note,p_request:p.request_id})));}
 if(p.action==='update'){{const dup=await taken([p.profile.phone??'',...(p.profile.phones??[]).map((x:any)=>x.number)],null,p.id);if(dup)return json({error:dup},409);}if(p.subscription_start&&p.subscription_end&&p.subscription_start>p.subscription_end)return json({error:'মেয়াদের শুরু শেষের পরে হতে পারে না'},400);checked(await auth.rpc('admin_save_member',{p_user:p.id,p_profile:p.profile,p_notes:p.notes,p_started:p.started_at,p_start:p.subscription_start,p_end:p.subscription_end}));return json({ok:true});}
 if(p.action==='status'){
 const {data:roles}=await db.from('user_roles').select('role').eq('user_id',p.id);if(roles?.some(r=>r.role==='admin'))return json({error:'প্রশাসকের অ্যাকাউন্ট হোল্ড করা যাবে না'},400);
 // One state rule: a manual hold also stops any running trial; lifting a hold never turns a never-paid self sign-up into an unlimited account.
 const {data:acc}=await db.from('account_access').select('subscription_end').eq('user_id',p.id).maybeSingle();const {data:su}=await db.from('intl_signups').select('user_id').eq('user_id',p.id).maybeSingle();
 const unpaidSelf=p.status==='active'&&!!su&&!acc?.subscription_end;
 const patch:Record<string,unknown>=unpaidSelf?{status:'hold',hold_reason:'Self registration — subscription pending'}:{status:p.status,hold_reason:p.status==='hold'?((p.reason&&!/^Self registration/i.test(p.reason))?p.reason:'Admin hold'):''};if(p.status==='hold')patch.trial_ends_at=null;
 checked(await db.from('account_access').update({...patch,updated_at:new Date().toISOString()}).eq('user_id',p.id));await audit('account_'+p.status,p.id);return json({ok:true});}
 if(p.action==='work'){const allowed=['job_quotations','custom_quotations','gang_layouts','digital_jobs','magazine_plans','shop_orders','parties','party_notes','notes'];if(!allowed.includes(p.table))return json({error:'ভুল ভাগ'},400);let q=db.from(p.table).select('*',{count:'exact'}).eq('user_id',p.id);if(p.table==='digital_jobs'&&p.engine==='laser')q=q.eq('data->>engine','laser');if(p.table==='digital_jobs'&&p.engine==='other')q=q.or('data->>engine.is.null,data->>engine.neq.laser');if(p.table==='party_notes'&&p.party)q=q.eq('party_id',p.party);if(p.table==='parties')q=q.not('kind','eq','customer');const r=await q.order('created_at',{ascending:false}).range((p.page-1)*25,p.page*25-1);return json({rows:checked(r),total:r.count});}
 if(p.action==='media'){
 // A requested private object must belong to the selected customer, not just be a valid bucket/path.
 const owns=checked(await auth.rpc('admin_customer_owns_media',{_user:p.id,_bucket:p.bucket,_path:p.path}));
 if(!owns)return json({error:'এই গ্রাহকের ফাইল নয়'},403);
 const signed=checked(await db.storage.from(p.bucket).createSignedUrl(p.path,300));return json({url:signed.signedUrl});
 }
 if(p.action==='reset-link'){
 let origin='';try{origin=new URL(p.origin).origin;}catch{/* fallback */}const allowedOrigins=new Set(['https://id-preview--51c87f9c-7895-44de-832d-f85c33c3efdd.lovable.app','https://sunprinting.lovable.app','https://pressforma.online','https://www.pressforma.online',Deno.env.get('SITE_URL')].filter(Boolean));if(!allowedOrigins.has(origin))origin='https://sunprinting.lovable.app';
 const {error}=await db.auth.resetPasswordForEmail(target.email,{redirectTo:origin+'/reset-password'});if(error){console.error('reset-link failed',error.status,error.message);const limited=error.status===429||/rate|limit/i.test(error.message);return json({error:limited?'এক ঘণ্টায় ইমেইল পাঠানোর সীমা শেষ — "পাসওয়ার্ড বদলের লিংক কপি করুন" চেপে WhatsApp-এ পাঠান':'ইমেইল পাঠানো যায়নি — "পাসওয়ার্ড বদলের লিংক কপি করুন" চেপে WhatsApp-এ পাঠান'},400);}await audit('password_reset_requested',p.id);return json({ok:true});
 }
 if(p.action==='reset-sms'){
 let origin='';try{origin=new URL(p.origin).origin;}catch{/* fallback */}const ok=new Set(['https://id-preview--51c87f9c-7895-44de-832d-f85c33c3efdd.lovable.app','https://sunprinting.lovable.app','https://pressforma.online','https://www.pressforma.online',Deno.env.get('SITE_URL')].filter(Boolean));if(!ok.has(origin))origin='https://sunprinting.lovable.app';
 const {data:pr}=await db.from('profiles').select('phone').eq('id',p.id).maybeSingle();const raw=String(pr?.phone??'');let d=raw.replace(/\D/g,'');if(d.startsWith('880'))d=d.slice(3);if(d.length===10&&d.startsWith('1'))d='0'+d;const bd=/^01[3-9]\d{8}$/.test(d)?d:null;const intl='+'+raw.replace(/\D/g,'');
 if(!bd&&!/^\+[1-9]\d{7,14}$/.test(intl))return json({error:'এই সদস্যের প্রোফাইলে সঠিক মোবাইল নম্বর নেই'},400);
 const {data,error}=await db.auth.admin.generateLink({type:'recovery',email:target.email,options:{redirectTo:origin+'/reset-password'}});
 if(error||!data?.properties?.action_link)return json({error:'লিংক তৈরি হয়নি; কিছুক্ষণ পরে চেষ্টা করুন'},400);
 const abc='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';const rnd=crypto.getRandomValues(new Uint8Array(8));const code=Array.from(rnd,x=>abc[x%abc.length]).join('');checked(await db.from('password_link_codes').insert({code,user_id:p.id,action_link:data.properties.action_link}));
 const text=`Your PressForma password reset link: ${origin}/reset/${code} Do not share.`;
 let sent=false;
 if(bd){const cid=Deno.env.get('BULKSMS_CUSTOMER_ID'),key=Deno.env.get('BULKSMS_API_KEY');if(cid&&key){const r=await fetch('https://www.24bulksmsbd.com/api/smsSendApi',{method:'POST',body:new URLSearchParams({customer_id:cid,api_key:key,message:text,mobile_no:bd})});const t=await r.text();sent=r.ok&&/success/i.test(t);if(!sent)console.error('reset sms bd',t.slice(0,200));}}
 else{const tk=Deno.env.get('TELNYX_API_KEY'),from=Deno.env.get('TELNYX_FROM_NUMBER');if(tk&&from){const r=await fetch('https://api.telnyx.com/v2/messages',{method:'POST',headers:{Authorization:`Bearer ${tk}`,'Content-Type':'application/json'},body:JSON.stringify({from,to:intl,text})});sent=r.ok;if(!sent)console.error('reset sms intl',r.status,(await r.text()).slice(0,300));}}
 if(!sent)return json({error:'SMS পাঠানো যায়নি — "পাসওয়ার্ড বদলের লিংক কপি করুন" চেপে WhatsApp-এ পাঠান'},400);
 await audit('password_reset_sms',p.id);return json({ok:true,phone:bd??intl});
 }
 if(p.action==='recovery-link'){
 let origin='';try{origin=new URL(p.origin).origin;}catch{/* fallback */}const ok=new Set(['https://id-preview--51c87f9c-7895-44de-832d-f85c33c3efdd.lovable.app','https://sunprinting.lovable.app','https://pressforma.online','https://www.pressforma.online',Deno.env.get('SITE_URL')].filter(Boolean));if(!ok.has(origin))origin='https://sunprinting.lovable.app';
 const {data,error}=await db.auth.admin.generateLink({type:'recovery',email:target.email,options:{redirectTo:origin+'/reset-password'}});
 if(error||!data?.properties?.action_link)return json({error:'লিংক তৈরি হয়নি; কিছুক্ষণ পরে চেষ্টা করুন'},400);
 const abc='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';const rnd=crypto.getRandomValues(new Uint8Array(8));const code=Array.from(rnd,x=>abc[x%abc.length]).join('');checked(await db.from('password_link_codes').insert({code,user_id:p.id,action_link:data.properties.action_link}));await audit('password_link_copied',p.id);return json({link:origin+'/reset/'+code});
 }
 if(p.action==='notes-tree'){
 const folders=checked(await db.from('note_folders').select('id,title,subtitle,group_label,deleted_at,created_at').eq('user_id',p.id).order('sort_order'));
 const notes=checked(await db.from('notes').select('id,folder_id,kind,body,image_path,audio_path,deleted_at,created_at').eq('user_id',p.id).order('sort_order',{ascending:false})) as {image_path:string|null;audio_path:string|null;url?:string}[];
 const sign=async(bucket:string,paths:string[])=>{if(!paths.length)return new Map<string,string>();const r=await db.storage.from(bucket).createSignedUrls(paths,3600);return new Map((r.data??[]).filter(x=>x.signedUrl).map(x=>[x.path as string,x.signedUrl]));};
 const imgs=notes.map(n=>n.image_path).filter((x):x is string=>!!x);
 const maps=[await sign('note-images',imgs.filter(x=>!x.endsWith('.mp4'))),await sign('work-videos',imgs.filter(x=>x.endsWith('.mp4'))),await sign('note-audio',notes.map(n=>n.audio_path).filter((x):x is string=>!!x))];
 for(const n of notes){const k=n.image_path||n.audio_path;if(k)n.url=maps.map(m=>m.get(k)).find(Boolean);}
 await audit('notes_viewed',p.id);return json({folders,notes});
 }
 if(p.action==='set-email'){const em=p.email.toLowerCase();const dup=await taken([],em,p.id);if(dup)return json({error:dup},409);
 const {data:old}=await db.auth.admin.getUserById(p.id);const {error}=await db.auth.admin.updateUserById(p.id,{email:em,email_confirm:true});
 if(error)return json({error:/already|exists|registered/i.test(error.message)?'এই ইমেইলে আগে থেকেই একটি অ্যাকাউন্ট আছে':'ইমেইল বদলানো যায়নি'},400);
 await audit('email_changed_by_admin',p.id,{from:old?.user?.email??'',to:em});return json({ok:true,email:em});}
 if(p.action==='set-password'){const {error}=await db.auth.admin.updateUserById(p.id,{password:p.password});if(error)return json({error:'পাসওয়ার্ড বসানো যায়নি'},400);await audit('password_set_by_admin',p.id);return json({ok:true});}

 if(p.action==='delete-applicant'){
  // Only an unpaid self sign-up (never admin, never anyone with payments or a paid period) can be removed here.
  const {data:isAdm}=await db.rpc('has_role',{_user_id:p.id,_role:'admin'});if(isAdm||p.id===user.id)return json({error:'এই অ্যাকাউন্ট মোছা যাবে না'},400);
  const {data:su}=await db.from('intl_signups').select('user_id').eq('user_id',p.id).maybeSingle();const {data:acc}=await db.from('account_access').select('subscription_end').eq('user_id',p.id).maybeSingle();const {count}=await db.from('subscription_payments').select('id',{count:'exact',head:true}).eq('user_id',p.id).gt('amount',0);
  if(!su||acc?.subscription_end||(count??0)>0)return json({error:'ইনি টাকা দেওয়া সদস্য — আবেদন হিসেবে মোছা যাবে না'},400);
  {const e=await purgeUser(db,p.id);if(e)return json({error:'আবেদন মোছা যায়নি: '+e},400);}
  await audit('applicant_deleted',p.id,{email:target.email});return json({ok:true});
 }
 if(p.action==='delete-member'){
  if(p.id===user.id)return json({error:'নিজের অ্যাকাউন্ট মোছা যাবে না'},400);
  const {data:isAdm}=await db.rpc('has_role',{_user_id:p.id,_role:'admin'});if(isAdm)return json({error:'অ্যাডমিনকে মোছা যাবে না'},400);
  if(String(target.email||'').toLowerCase()!==p.email.trim().toLowerCase())return json({error:'ইমেইল মেলেনি'},400);
  const {data:lk}=await auth.rpc('get_app_locks');
  if(lk?.has_pin&&lk?.locks?.member_delete){const {data:ok}=await auth.rpc('check_app_pin',{p_pin:p.pin});if(!ok)return json({error:'পিন ভুল'},403);}
  {const e=await purgeUser(db,p.id);if(e)return json({error:'অ্যাকাউন্ট মোছা যায়নি: '+e},400);}
  await audit('member_deleted',p.id,{email:target.email});return json({ok:true});
 }
 if(p.action==='backup-data'){
  const data:Record<string,unknown[]>={};
  for(const t of p.tables){const rows:unknown[]=[];for(let f=0;;f+=1000){const r=checked(await db.from(t).select('*').eq('user_id',p.id).range(f,f+999))??[];rows.push(...r);if(r.length<1000)break;}data[t]=rows;}
  await audit('customer_backup',p.id,{tables:p.tables});
  return json({tables:data});
 }
 if(p.action==='backup-links'){
  // Only files whose path or owner belongs to this member are signed.
  const links:Record<string,string>={};const by=new Map<string,string[]>();
  for(const r of p.refs){if(!r.path.startsWith(p.id+'/'))continue;by.set(r.bucket,[...(by.get(r.bucket)??[]),r.path]);}
  for(const [b,paths] of by){const {data}=await db.storage.from(b).createSignedUrls(paths,3600);for(const x of data??[])if(x.signedUrl&&x.path)links[`${b}|${x.path}`]=x.signedUrl;}
  return json({links});
 }
 return json({error:'অনুরোধ সঠিক নয়'},400);
 }catch{return json({error:'অনুরোধ সম্পন্ন হয়নি। আবার চেষ্টা করুন।'},500)}
});

const USER_TABLES=['notes','note_folders','note_groups','party_notes','party_bills','order_payments','shop_tasks','shop_orders','parties','job_quotations','custom_quotations','gang_layouts','magazine_plans','digital_jobs','quick_tasks','user_settings','notice_reads','notice_seen_keys','user_devices','forced_signouts','app_locks','account_support_requests','subscription_cancel_requests','password_link_codes','subscription_payments','admin_customer_notes','admin_member_notes','intl_signups','user_roles','account_access'];
const USER_BUCKETS=['note-images','note-audio','work-videos','order-files','quotation-files','quick-media','admin-files'];
// Removes every trace of one user (files, rows, login, profile). Returns an error label or null.
// deno-lint-ignore no-explicit-any
async function purgeUser(db:any,id:string):Promise<string|null>{
 for(const b of USER_BUCKETS){
  const walk=async(prefix:string):Promise<string[]>=>{const {data}=await db.storage.from(b).list(prefix,{limit:1000});const out:string[]=[];for(const f of data??[]){const path=prefix?`${prefix}/${f.name}`:f.name;if(f.id)out.push(path);else out.push(...await walk(path));}return out;};
  try{const files=await walk(id);for(let i=0;i<files.length;i+=100)await db.storage.from(b).remove(files.slice(i,i+100));}catch{/* bucket may be missing */}
 }
 for(const t of USER_TABLES){const {error}=await db.from(t).delete().eq('user_id',id);if(error)return t;}
 const {error}=await db.auth.admin.deleteUser(id);if(error&&!/not.?found/i.test(error.message))return 'login';
 const {error:pe}=await db.from('profiles').delete().eq('id',id);if(pe)return 'profiles';
 return null;
}
