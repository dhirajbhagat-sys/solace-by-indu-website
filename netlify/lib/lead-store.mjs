import {getStore,getDeployStore} from '@netlify/blobs';
import {GoogleAuth} from 'google-auth-library';
import {sheetRow} from './lead-core.mjs';
export function leadStore(context){return context.deploy?.context==='production'?getStore({name:'solace-private-leads',consistency:'strong'}):getDeployStore({name:'solace-private-leads',consistency:'strong'});}
export function settings(){return {enabled:Netlify.env.get('LEAD_CAPTURE_ENABLED')==='true',sheetId:Netlify.env.get('GOOGLE_SHEET_ID'),account:Netlify.env.get('GOOGLE_SERVICE_ACCOUNT_JSON')};}
export async function toSheets(lead,{sheetId,account}){
 if(!sheetId||!account||!/^[A-Za-z0-9_-]+$/.test(sheetId))throw Error('Sheets not configured');
 const config=JSON.parse(account);const auth=new GoogleAuth({credentials:config,scopes:['https://www.googleapis.com/auth/spreadsheets']});
 const client=await auth.getClient(),token=await client.getAccessToken();if(!token.token)throw Error('Sheets auth failed');
 const tab=lead.form==='journal'?'Journal':'Enquiries',base='https://sheets.googleapis.com/v4/spreadsheets/'+sheetId+'/values/';
 const headers={Authorization:'Bearer '+token.token,'Content-Type':'application/json'};
 // Read the unique ID column before appending so a delayed retry can recover safely.
 const check=await fetch(base+encodeURIComponent("'"+tab+"'!A2:A"),{headers,signal:AbortSignal.timeout(5000)});
 if(!check.ok)throw Error('Sheets read failed');
 const data=await check.json();if((data.values||[]).some(row=>row[0]===lead.id))return;
 const out=await fetch(base+encodeURIComponent("'"+tab+"'!A:L")+':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',{method:'POST',headers,body:JSON.stringify({values:[sheetRow(lead)]}),signal:AbortSignal.timeout(5000)});
 if(!out.ok)throw Error('Sheets write failed');
}
export async function deliver(store,lead,config){
 const key='pending/'+lead.id;
 await toSheets(lead,config);
 // Keep a non-personal receipt for retry deduplication; remove the temporary lead only after verified delivery.
 await store.setJSON('delivered/'+lead.id,{deliveredAt:new Date().toISOString()});
 await store.delete(key);
}
