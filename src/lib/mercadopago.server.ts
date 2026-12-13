import { z } from 'zod';
import { approvedRecharge } from './payment-rules';
export class MercadoPaymentError extends Error { constructor(public status:number,body:string){super(`Mercado Pago [${status}]: ${body}`);} }
export async function mercadoRequest(path:string,method='GET',body?:unknown,idempotencyKey?:string){
 const key=process.env['LOVABLE_API_KEY'];const connection=process.env['MERCADOPAGO_CONNECTION_KEY'];if(!key||!connection)throw new Error('Mercado Pago não configurado.');
 const response=await fetch(`https://connector-gateway.lovable.dev/mercadopago/${path}`,{method,headers:{Authorization:`Bearer ${key}`,'X-Connection-Api-Key':connection,'Content-Type':'application/json',...(idempotencyKey?{'X-Idempotency-Key':idempotencyKey}:{})},...(body?{body:JSON.stringify(body)}:{})});
 if(!response.ok){const text=await response.text();console.error(`Mercado Pago [${response.status}]: ${text}`);if(response.status===404)return null;throw new MercadoPaymentError(response.status,text);}return response.json() as Promise<unknown>;
}
const paymentSchema=z.object({id:z.union([z.string(),z.number()]),status:z.string(),currency_id:z.string(),transaction_amount:z.number(),external_reference:z.string().nullable(),live_mode:z.boolean()});
export async function confirmPayment(paymentId:string){
 if(!/^\d+$/.test(paymentId))return false;
 const raw=await mercadoRequest(`v1/payments/${paymentId}`);if(!raw)return false;
 const payment=paymentSchema.parse(raw);if(!payment.external_reference||!z.string().uuid().safeParse(payment.external_reference).success)return false;
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');const {data:order,error}=await supabaseAdmin.from('jose_recharges').select('*').eq('id',payment.external_reference).maybeSingle();if(error)throw error;if(!order||!payment.live_mode)return false;
 if(['refunded','charged_back'].includes(payment.status)){const {data,error:reverseError}=await supabaseAdmin.rpc('reverse_jose_recharge',{p_order:order.id,p_payment:String(payment.id)});if(reverseError)throw reverseError;return data;}
 if(!approvedRecharge(payment,order.amount_cents))return false;
 const {data,error:confirmError}=await supabaseAdmin.rpc('confirm_jose_recharge',{p_order:order.id,p_payment:String(payment.id),p_amount:order.amount_cents});if(confirmError)throw confirmError;return data;
}