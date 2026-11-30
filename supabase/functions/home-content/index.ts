import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function imageMime(path: string, fallback?: string): string {
 const ext = path.split('.').pop()?.toLowerCase() ?? '';
 if (ext === 'png') return 'image/png';
 if (ext === 'webp') return 'image/webp';
 if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
 return fallback && fallback.startsWith('image/') ? fallback : 'application/octet-stream';
}

Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});
 const headers={...corsHeaders,'Content-Type':'application/json','Cache-Control':'no-store'};
 try{const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');if(!url||!key)throw new Error();
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const reqUrl=new URL(req.url);
 const id=reqUrl.searchParams.get('id');
 const slot=reqUrl.searchParams.get('slot');
 if(req.method==='GET'&&id){
  if(!UUID_RE.test(id)||(slot!=='desktop'&&slot!=='mobile'))return new Response('Invalid request',{status:400,headers:{...corsHeaders,'Cache-Control':'no-store'}});
  const {data:row,error:rowErr}=await db.from('home_content').select('image_path,mobile_image_path').eq('id',id).eq('enabled',true).maybeSingle();
  if(rowErr||!row)return new Response('Not found',{status:404,headers:{...corsHeaders,'Cache-Control':'no-store'}});
  const path=slot==='mobile'?row.mobile_image_path:row.image_path;
  if(!path)return new Response('Not found',{status:404,headers:{...corsHeaders,'Cache-Control':'no-store'}});
  const {data:blob,error:dlErr}=await db.storage.from('home-media').download(path);
  if(dlErr||!blob)return new Response('Not found',{status:404,headers:{...corsHeaders,'Cache-Control':'no-store'}});
  return new Response(blob,{status:200,headers:{...corsHeaders,'Content-Type':imageMime(path,blob.type),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }
 const {data,error}=await db.from('home_content').select('*').eq('enabled',true).order('sort_order').order('id').limit(500);if(error)throw error;
 const base=`${url}/functions/v1/home-content`;
 const rows=data.map(row=>({...row,image_url:row.image_path?`${base}?id=${encodeURIComponent(row.id)}&slot=desktop`:'',mobile_image_url:row.mobile_image_path?`${base}?id=${encodeURIComponent(row.id)}&slot=mobile`:''}));
 return new Response(JSON.stringify({rows}),{headers});
 }catch{return new Response(JSON.stringify({error:'হোমপেজের বিষয়বস্তু লোড হয়নি'}),{status:500,headers});}
});
