import test from 'node:test';
import assert from 'node:assert/strict';
import {PACKAGES,normalizeBankReference,paymentCode,purchasedCreditIds} from '../payment-model.js';
test('larger packages save exactly 20, 30 and 40 percent against the single test price',()=>{assert.deepEqual(PACKAGES.filter(p=>p.quantity>0).map(p=>[p.quantity,p.amountKzt,p.discount]),[[1,200,0],[5,800,20],[10,1400,30],[20,2400,40]]);});
test('bank receipt references are normalized before deduplication',()=>{assert.equal(normalizeBankReference('bank-123 456'),'BANK123456');for(const bad of ['', '123','../../receipt','<script>'])assert.throws(()=>normalizeBankReference(bad));});
test('payment codes are readable and grant exactly one unique slot per test',()=>{const code=paymentCode();assert.match(code,/^TP-[A-HJ-NP-Z2-9]{8}$/);const ids=purchasedCreditIds([{id:code,quantity:20}]);assert.equal(ids.length,20);assert.equal(new Set(ids).size,20);assert.equal(ids[19],code+'_19');assert.deepEqual(purchasedCreditIds([{id:code,quantity:999},{id:'forged',quantity:20}]),[]);});
