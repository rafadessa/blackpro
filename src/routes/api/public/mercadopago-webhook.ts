import {createFileRoute} from '@tanstack/react-router';
export const Route=createFileRoute('/api/public/mercadopago-webhook')({server:{handlers:{POST:async({request})=>{
 const url=new URL(request.url);const type=url.searchParams.get('type')??url.searchParams.get('topic');const id=url.searchParams.get('data.id')??url.searchParams.get('id');
 if(type!=='payment'||!id||!/^\d+$/.test(id))return Response.json({received:true});
 try{const {confirmPayment}=await import('@/lib/mercadopago.server');await confirmPayment(id);return Response.json({received:true});}catch(error){console.error('Mercado Pago confirmation failed',error);return Response.json({received:false},{status:500});}
}}}});