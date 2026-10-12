import {createClient} from 'npm:@supabase/supabase-js@2';
Deno.serve(async req=>{
 const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),anon=Deno.env.get('SUPABASE_ANON_KEY');
 if(!url||!key||!anon)return new Response('',{status:503});
 const auth=createClient(url,anon,{global:{headers:{Authorization:req.headers.get('Authorization')||''}}});
 const {data:{user}}=await auth.auth.getUser();if(!user)return new Response('',{status:401});
 const {data:role}=await auth.rpc('has_role',{_user_id:user.id,_role:'admin'});if(!role)return new Response('',{status:403});
 const db=createClient(url,key);
 for(const id of ['f77556a4-481c-40bf-9bb6-d142bbe29f1f','5685a464-54a3-423d-b94b-b519b98961d0']){
 const {data}=await db.auth.admin.getUserById(id);if(!data.user?.email?.startsWith('pf-test-')||!data.user.email.endsWith('@example.com'))continue;
 for(const table of ['job_quotations','account_access','admin_customer_notes']){const r=await db.from(table).delete().eq('user_id',id);if(r.error)return new Response('',{status:500});}
 const r=await db.auth.admin.deleteUser(id);if(r.error)return new Response('',{status:500});
 }
 return Response.json({cleaned:true});
});
