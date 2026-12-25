import {createHash,createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
const DAY=86400000;
const origin='https://graph.instagram.com';
const keyFor=seed=>createHash('sha256').update('solace-ig-token-v1:'+seed).digest();
function seal(token,seed){const iv=randomBytes(12);const cipher=createCipheriv('aes-256-gcm',keyFor(seed),iv);const encrypted=Buffer.concat([cipher.update(token,'utf8'),cipher.final()]);return [iv,cipher.getAuthTag(),encrypted].map(x=>x.toString('base64')).join('.');}
function unseal(value,seed){try{const [iv,tag,ciphertext]=value.split('.').map(x=>Buffer.from(x,'base64'));const decipher=createDecipheriv('aes-256-gcm',keyFor(seed),iv);decipher.setAuthTag(tag);return Buffer.concat([decipher.update(ciphertext),decipher.final()]).toString('utf8');}catch{return null;}}
function safeInstagram(value){try{const u=new URL(value);if(u.protocol==='https:'&&['www.instagram.com','instagram.com'].includes(u.hostname)&&/^\/(reel|p)\/[A-Za-z0-9_-]+\/?$/.test(u.pathname))return 'https://www.instagram.com'+u.pathname;}catch{}return null;}
function safeThumb(value){try{const u=new URL(value);if(u.protocol==='https:'&&(u.hostname.endsWith('.cdninstagram.com')||u.hostname.endsWith('.fbcdn.net')))return u.href;}catch{}return null;}
export function normalizeReels(data){const ids=new Set();return data.filter(x=>x?.media_product_type==='REELS'&&x.media_type==='VIDEO'&&typeof x.id==='string'&&safeInstagram(x.permalink)&&Number.isFinite(Date.parse(x.timestamp))).sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp)).filter(x=>{if(ids.has(x.id))return false;ids.add(x.id);return true;}).slice(0,6).map(x=>({platform:'instagram',id:x.id,permalink:safeInstagram(x.permalink),thumbnail:safeThumb(x.thumbnail_url),caption:typeof x.caption==='string'?x.caption.slice(0,400):'',publishedAt:x.timestamp}));}
async function request(fetcher,url,token){let response;try{response=await fetcher(url,{headers:token?{Authorization:'Bearer '+token}:{},signal:AbortSignal.timeout(3500),redirect:'error'});}catch{throw new Error('Meta request failed');}if(!response.ok)throw new Error('Meta API HTTP '+response.status);let body;try{body=await response.json();}catch{throw new Error('Meta response invalid');}if(body.error)throw new Error('Meta API reported an error');return body;}
export async function syncInstagram({seed,version='v23.0',fetcher=fetch,feedStore,credentialStore,now=Date.now()}){
  if(!seed)throw new Error('Instagram access token is not configured');
  if(!/^v\d+\.\d+$/.test(version))throw new Error('Invalid Instagram API version');
  const state=await credentialStore.get('token',{type:'json'});
  const prior=state?.encrypted?unseal(state.encrypted,seed):null;
  let token=prior||seed;
  // Verify correct account before refreshing credentials or storing public data.
  const me=await request(fetcher,origin+'/'+version+'/me?fields=user_id,username',token);
  if(me.username?.toLowerCase()!=='solacebyindu'||!/^\d+$/.test(String(me.user_id??me.id??'')))throw new Error('Unexpected Instagram account');
  // The initial token must be freshly generated and long-lived. Refresh every 30 days.
  if(prior&&now-state.refreshedAt>=30*DAY){
    const url=new URL(origin+'/refresh_access_token');url.searchParams.set('grant_type','ig_refresh_token');url.searchParams.set('access_token',token);
    const renewed=await request(fetcher,url);
    if(typeof renewed.access_token!=='string'||!renewed.access_token)throw new Error('Meta token renewal failed');
    token=renewed.access_token;
    await credentialStore.setJSON('token',{encrypted:seal(token,seed),refreshedAt:now});
  }else if(!prior){await credentialStore.setJSON('token',{encrypted:seal(token,seed),refreshedAt:now});}
  const all=[];let url=new URL(origin+'/'+version+'/'+String(me.user_id??me.id)+'/media');
  url.searchParams.set('fields','id,media_type,media_product_type,permalink,thumbnail_url,caption,timestamp');url.searchParams.set('limit','50');
  for(let page=0;page<4;page++){
    const result=await request(fetcher,url,token);
    if(!Array.isArray(result.data))throw new Error('Meta media response invalid');
    all.push(...result.data);
    if(normalizeReels(all).length>=6||!result.paging?.next)break;
    // Never follow an arbitrary URL or copy credentials from response URLs.
    const next=new URL(result.paging.next);if(next.origin!==origin||next.pathname!==url.pathname)throw new Error('Unexpected pagination URL');
    const cursor=next.searchParams.get('after');if(!cursor)throw new Error('Missing pagination cursor');url.searchParams.set('after',cursor);
  }
  const feed={updatedAt:new Date(now).toISOString(),items:normalizeReels(all)};
  await feedStore.setJSON('latest',feed);return feed;
}
