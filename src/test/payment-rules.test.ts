import {describe,it,expect} from 'vitest';
import {approvedRecharge} from '@/lib/payment-rules';
describe('Confirmação Pix',()=>{
 it('libera apenas pagamentos aprovados com valor e moeda iguais',()=>{expect(approvedRecharge({status:'approved',currency_id:'BRL',transaction_amount:50},5000)).toBe(true);expect(approvedRecharge({status:'pending',currency_id:'BRL',transaction_amount:50},5000)).toBe(false);expect(approvedRecharge({status:'approved',currency_id:'USD',transaction_amount:50},5000)).toBe(false);expect(approvedRecharge({status:'approved',currency_id:'BRL',transaction_amount:25},5000)).toBe(false);});
});