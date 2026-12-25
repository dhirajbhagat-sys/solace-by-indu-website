import {randomUUID} from 'node:crypto';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const interests=new Set(['A discovery call','The Way Back To You (6-session journey)','Relationship coaching','Confidence coaching','Just exploring']);
export function validateLead(data,now=new Date()){
 const get=(name,max)=>{const val=data.get(name);if(typeof val!=='string')return '';return val.trim().slice(0,max);};
 if(get('bot-field',100)||get('consent',10)!=='yes')throw Error('Invalid submission');
 const form=get('form-name',20),name=get('name',150),email=get('email',254);
 if(!['enquiry','journal'].includes(form)||!name||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Invalid submission');
 const phone=form==='enquiry'?get('phone',40):'',interest=form==='enquiry'?get('interest',100):'',message=form==='enquiry'?get('message',1500):'';
 if(form==='enquiry'&&!interests.has(interest))throw Error('Invalid submission');
 const proposed=get('submission_id',36),id=UUID.test(proposed)?proposed:randomUUID();
 return {id,receivedAt:now.toISOString(),form,name,email,phone,interest,message,consent:'yes',newsletter:form==='journal'&&get('newsletter',10)==='yes'?'yes':'no',source:form==='journal'?'gratitude-journal':'contact'};
}
export function sheetRow(lead){return [lead.id,lead.receivedAt,lead.form,lead.name,lead.email,lead.phone,lead.interest,lead.message,lead.consent,lead.newsletter,lead.source,'New'];}
export function redirectFor(lead){return lead.form==='journal'?'/journal-thanks':'/thank-you';}
