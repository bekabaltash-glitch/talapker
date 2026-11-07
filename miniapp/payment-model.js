// Public offer data. The same offer is independently enforced by Firestore rules.
export const PAYMENT_ADMIN_UID='tg_b8bb23e5933312e135d9748161988d02';
export const PACKAGES=Object.freeze([
  {id:'single',quantity:1,amountKzt:200},
  {id:'five',quantity:5,amountKzt:800},
  {id:'ten',quantity:10,amountKzt:1400},
  {id:'twenty',quantity:20,amountKzt:2400}
].map(p=>Object.freeze({...p,unitKzt:p.amountKzt/p.quantity,discount:100-p.amountKzt/(200*p.quantity)*100})));
export const paymentStatus=s=>({pending:'Төлем күтілуде',submitted:'Растау күтілуде',approved:'Тесттер қосылды',rejected:'Расталмады',canceled:'Жабылды'}[s]||s);
export function paymentCode(random=crypto){const bytes=new Uint8Array(8);random.getRandomValues(bytes);return 'TP-'+Array.from(bytes,b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');}
export function normalizeBankReference(value){const reference=String(value||'').replace(/[\s-]/g,'').toUpperCase();if(!/^[A-Z0-9]{6,40}$/.test(reference))throw new Error('Kaspi чегіндегі операция нөмірін толық енгізіңіз.');return reference;}
export function purchasedCreditIds(purchases){return purchases.flatMap(p=>Number.isInteger(p.quantity)&&[1,5,10,20].includes(p.quantity)&&/^TP-[A-HJ-NP-Z2-9]{8}$/.test(p.id)?Array.from({length:p.quantity},(_,i)=>`${p.id}_${i}`):[]);}
export function formatKzt(value){return new Intl.NumberFormat('kk-KZ').format(value)+' ₸';}
