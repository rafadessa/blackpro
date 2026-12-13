import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { instanceForUser } from './evolution-instance';
import { z } from 'zod';
const instanceSchema = z.object({ name:z.string(), connectionStatus:z.string() });
const qrSchema = z.object({ base64:z.string().optional(), qrcode:z.object({base64:z.string().optional()}).optional() }).passthrough();
export const getWhatsAppStatus = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {evolutionRequest}=await import('./evolution.server');
 const name=instanceForUser(context.userId);
 const response=z.array(instanceSchema).parse(await evolutionRequest(`/instance/fetchInstances?instanceName=${encodeURIComponent(name)}`, 'GET', undefined, true));
 const instance=response.find(item=>item.name===name);
 return {exists:!!instance,status:instance?.connectionStatus==='open'?'connected':instance?.connectionStatus==='connecting'?'waiting':'disconnected'};
});
export const connectWhatsApp = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {evolutionRequest}=await import('./evolution.server');
 const name=instanceForUser(context.userId);
 const instances=z.array(instanceSchema).parse(await evolutionRequest(`/instance/fetchInstances?instanceName=${encodeURIComponent(name)}`, 'GET', undefined, true));
 const existing=instances.find(item=>item.name===name);
 if(existing?.connectionStatus==='open') return {status:'connected',qr:null};
 const result=existing ? await evolutionRequest(`/instance/connect/${encodeURIComponent(name)}`) : await evolutionRequest('/instance/create','POST',{instanceName:name,integration:'WHATSAPP-BAILEYS',qrcode:true,groupsIgnore:true,readMessages:false,readStatus:false,syncFullHistory:false});
 const parsed=qrSchema.parse(result); const base64=parsed.base64??parsed.qrcode?.base64;
 if(!base64) return {status:'waiting',qr:null};
 const qr=base64.startsWith('data:image/png;base64,')?base64:`data:image/png;base64,${base64}`;
 if(!/^data:image\/png;base64,[A-Za-z0-9+/=\r\n]+$/.test(qr))throw new Error('A Evolution API retornou um QR Code inválido.');
 return {status:'waiting',qr};
});