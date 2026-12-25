import {syncInstagram} from '../lib/instagram.mjs';
import {stores} from '../lib/stores.mjs';
export default async (_request,context)=>{
  try{
    const seed=Netlify.env.get('IG_ACCESS_TOKEN');
    if(!seed){console.info('Social sync skipped: Instagram token not configured');return new Response('Not configured',{status:503});}
    const data=await syncInstagram({seed,version:Netlify.env.get('IG_API_VERSION')||'v23.0',...stores(context)});
    console.info('Instagram sync successful: '+data.items.length+' Reels');
    return new Response('Updated');
  }catch(err){console.error('Instagram sync failed: '+(err instanceof Error&&/^(Meta API HTTP \d+|Meta request failed|Meta response invalid|Meta API reported an error|Unexpected Instagram account|Meta token renewal failed|Meta media response invalid|Unexpected pagination URL|Missing pagination cursor|Invalid Instagram API version)$/.test(err.message)?err.message:'Internal storage or runtime error'));return new Response('Sync failed; previous feed retained',{status:500});}
};
export const config={schedule:'30 0 * * *'};
