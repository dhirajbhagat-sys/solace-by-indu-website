import {getStore,getDeployStore} from '@netlify/blobs';
export function stores(context){const production=context.deploy?.context==='production';const open=name=>production?getStore({name,consistency:'strong'}):getDeployStore({name,consistency:'strong'});return {feedStore:open('solace-social-feed'),credentialStore:open('solace-social-private')};}
