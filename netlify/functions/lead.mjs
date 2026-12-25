import {validateLead,redirectFor} from '../lib/lead-core.mjs';
import {leadStore,settings,deliver} from '../lib/lead-store.mjs';
const json=(data,status)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export default async(request,context)=>{
 if(request.method!=='POST')return json({ok:false},405);
 const wantsJSON=(request.headers.get('accept')||'').includes('application/json');
 const reject=(status)=>wantsJSON?json({ok:false},status):new Response('Your submission could not be accepted. Please go back and try again, or contact Indu via the website.',{status,headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}});
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return reject(403);
 const config=settings();if(!config.enabled||!config.sheetId||!config.account)return reject(503);
 let lead;try{const type=request.headers.get('content-type')||'';if(!type.includes('application/x-www-form-urlencoded'))return reject(415);const raw=await request.text();if(raw.length>16000)return reject(413);lead=validateLead(new URLSearchParams(raw));}catch{return reject(400);}
 try{
   const store=leadStore(context), key='pending/'+lead.id;
   if(!(await store.get('delivered/'+lead.id,{type:'json'}))){
      const existing=await store.get(key,{type:'json'});
      if(!existing)await store.setJSON(key,lead,{onlyIfNew:true});
      // Store successfully before acknowledging; Sheets issues do not lose the enquiry.
      const pending=await store.get(key,{type:'json'});
      if(pending){try{await deliver(store,pending,config);}catch{console.warn('Lead queued for Sheets retry');}}
   }
   const redirect=redirectFor(lead);return wantsJSON?json({ok:true,redirect},200):new Response(null,{status:303,headers:{Location:redirect,'Cache-Control':'no-store'}});
 }catch{console.error('Lead capture storage failed');return reject(503);}
};
export const config={path:'/api/lead',method:'POST',rateLimit:{windowSize:60,windowLimit:10,aggregateBy:['ip']}};
