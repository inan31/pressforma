import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
const json=(b:unknown,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{...corsHeaders,'Content-Type':'application/json'}});
Deno.serve(async(req)=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});
 let code='';try{code=String((await req.json()).code||'').toUpperCase();}catch{/* bad body */}
 if(!/^[A-Z0-9]{8}$/.test(code))return json({error:'ভুল লিংক'},400);
 const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
 const {data}=await db.from('password_link_codes').update({used_at:new Date().toISOString()}).eq('code',code).is('used_at',null).gt('expires_at',new Date().toISOString()).select('action_link').maybeSingle();
 if(!data)return json({error:'লিংকটির মেয়াদ শেষ বা আগে ব্যবহার হয়েছে। নতুন লিংক চেয়ে নিন।'},404);
 return json({link:data.action_link});
});
