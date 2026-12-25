import {stores} from '../lib/stores.mjs';
export default async (request,context)=>{
  if(request.method!=='GET')return new Response('Method not allowed',{status:405});
  try{const {feedStore}=stores(context);const value=await feedStore.get('latest',{type:'json'});
    const publicData=value&&Array.isArray(value.items)?{updatedAt:value.updatedAt,items:value.items.slice(0,6).map(({platform,id,permalink,thumbnail,caption,publishedAt})=>({platform,id,permalink,thumbnail,caption,publishedAt}))}:{updatedAt:null,items:[]};
    return Response.json(publicData,{headers:{'Cache-Control':'public, max-age=300','Netlify-CDN-Cache-Control':'public, s-maxage=900, stale-while-revalidate=60'}});
  }catch{console.error('Social feed read failed');return Response.json({items:[]},{status:503,headers:{'Cache-Control':'no-store'}});}
};
export const config={path:'/api/social-feed'};
