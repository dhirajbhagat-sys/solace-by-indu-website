import {leadStore,settings,deliver} from '../lib/lead-store.mjs';
export default async(_req,context)=>{
 const cfg=settings();if(!cfg.enabled||!cfg.sheetId||!cfg.account)return new Response('Lead sync not configured',{status:503});
 try{
   const store=leadStore(context),{blobs}=await store.list({prefix:'pending/'});let delivered=0,failed=0;
   const deadline=Date.now()+22000;
   for(const item of blobs.slice(0,10)){if(Date.now()>deadline)break;const lead=await store.get(item.key,{type:'json'});if(!lead)continue;try{await deliver(store,lead,cfg);delivered++;}catch{failed++;}}
   console.info('Lead retry completed: '+delivered+' delivered, '+failed+' pending');
   return new Response('Retry completed');
 }catch{console.error('Lead retry storage failed');return new Response('Retry failed',{status:500});}
};
export const config={schedule:'15 * * * *'};
