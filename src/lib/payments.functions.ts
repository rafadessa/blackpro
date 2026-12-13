import {createServerFn} from '@tanstack/react-start';
import {requireSupabaseAuth} from '@/integrations/supabase/auth-middleware';
import {z} from 'zod';
export const createRecharge=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((input:unknown)=>z.object({amount:z.number().positive().max(10000).refine(n=>Math.abs(n*100-Math.round(n*100))<.000001),requestId:z.string().uuid()}).parse(input)).handler(async({data,context})=>{
 const {data:auth,error:authError}=await context.supabase.auth.getUser();if(authError||!auth.user?.email)throw new Error('Entre com um e-mail válido para recarregar.');
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
 let {data:order,error}=await supabaseAdmin.from('jose_recharges').select('*').eq('id',data.requestId).eq('user_id',context.userId).maybeSingle();if(error)throw error;
 if(!order){const result=await supabaseAdmin.from('jose_recharges').insert({id:data.requestId,user_id:context.userId,amount_cents:Math.round(data.amount*100)}).select().single();if(result.error)throw result.error;order=result.data;}
 if(order.qr_code&&order.qr_image)return {id:order.id,code:order.qr_code,image:order.qr_image,live:order.live_mode};
 if(order.status!=='pending')throw new Error('Essa solicitação já foi processada. Abra uma nova recarga.');
 const {mercadoRequest,MercadoPaymentError}=await import('./mercadopago.server');
 const notificationUrl=import.meta.env.PROD?'https://project--9c41ff42-132c-431b-acbc-c7513fd13843.lovable.app/api/public/mercadopago-webhook':'https://project--9c41ff42-132c-431b-acbc-c7513fd13843-dev.lovable.app/api/public/mercadopago-webhook';
 let response:unknown;
 try{response=await mercadoRequest('v1/payments','POST',{transaction_amount:order.amount_cents/100,payment_method_id:'pix',description:'Recarga Carteira José',external_reference:order.id,notification_url:notificationUrl,payer:{email:auth.user.email}},`pix-${order.id}-${order.attempt}`);}catch(error){if(error instanceof MercadoPaymentError&&error.status>=400&&error.status<500){const {error:attemptError}=await supabaseAdmin.from('jose_recharges').update({attempt:order.attempt+1}).eq('id',order.id).eq('attempt',order.attempt);if(attemptError)throw attemptError;}throw error;}
 const payment=z.object({id:z.union([z.number(),z.string()]),live_mode:z.boolean(),point_of_interaction:z.object({transaction_data:z.object({qr_code:z.string(),qr_code_base64:z.string()})})}).parse(response);
 const transaction=payment.point_of_interaction.transaction_data;
 const {error:saveError}=await supabaseAdmin.from('jose_recharges').update({mp_payment_id:String(payment.id),qr_code:transaction.qr_code,qr_image:transaction.qr_code_base64,live_mode:payment.live_mode}).eq('id',order.id);if(saveError)throw saveError;
 return {id:order.id,code:transaction.qr_code,image:transaction.qr_code_base64,live:payment.live_mode};
});
export const checkRecharge=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((input:unknown)=>z.object({id:z.string().uuid()}).parse(input)).handler(async({data,context})=>{
 const {data:order,error}=await context.supabase.from('jose_recharges').select('id,status,mp_payment_id').eq('id',data.id).single();if(error)throw error;if(order.status==='paid')return {paid:true};
 const {confirmPayment,mercadoRequest}=await import('./mercadopago.server');
 if(order.mp_payment_id)await confirmPayment(order.mp_payment_id);
 else {const response=await mercadoRequest(`v1/payments/search?external_reference=${encodeURIComponent(order.id)}&sort=date_created&criteria=desc`);const parsed=z.object({results:z.array(z.object({id:z.union([z.string(),z.number()]),status:z.string()}))}).parse(response);for(const payment of parsed.results.filter(item=>item.status==='approved'))await confirmPayment(String(payment.id));}
 const {data:updated,error:readError}=await context.supabase.from('jose_recharges').select('status').eq('id',order.id).single();if(readError)throw readError;return {paid:updated.status==='paid'};
});