import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});
 const headers={...corsHeaders,'Content-Type':'application/json','Cache-Control':'no-store'};
 try{const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');if(!url||!key)throw new Error();
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await db.from('home_content').select('*').eq('enabled',true).order('sort_order').order('id').limit(500);if(error)throw error;
 const rows=await Promise.all(data.map(async row=>{async function sign(path:string){if(!path)return '';const {data}=await db.storage.from('home-media').createSignedUrl(path,3600);return data?.signedUrl||'';}return {...row,image_url:await sign(row.image_path),mobile_image_url:await sign(row.mobile_image_path)};}));
 return new Response(JSON.stringify({rows}),{headers});
 }catch{return new Response(JSON.stringify({error:'হোমপেজের বিষয়বস্তু লোড হয়নি'}),{status:500,headers});}
});
