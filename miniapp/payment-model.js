// Public offer data. The same offer is independently enforced by Firestore rules.
export const PAYMENT_ADMIN_UID='tg_b8bb23e5933312e135d9748161988d02';
const SINGLE_DUEL_TICKET_KZT=50;
export const DUEL_TICKET_PACKAGES=Object.freeze([
  {id:'duel1',tickets:1,amountKzt:SINGLE_DUEL_TICKET_KZT},
  {id:'duel5',tickets:5,amountKzt:200},
  {id:'duel10',tickets:10,amountKzt:350},
  {id:'duel20',tickets:20,amountKzt:600}
].map(offer=>{
 const unitKzt=offer.amountKzt/offer.tickets;
 return Object.freeze({...offer,quantity:0,unitKzt,discount:Math.round((1-unitKzt/SINGLE_DUEL_TICKET_KZT)*100)});
}));
export const duelTicketOffer=id=>DUEL_TICKET_PACKAGES.find(offer=>offer.id===id);
export function duelTicketIds(purchases){
 return purchases.flatMap(purchase=>{
  const offer=duelTicketOffer(purchase.packageId);
  if(!offer||purchase.quantity!==0||purchase.amountKzt!==offer.amountKzt||!/^TP-[A-HJ-NP-Z2-9]{8}$/.test(purchase.id))return [];
  return Array.from({length:offer.tickets},(_,index)=>purchase.id+'_'+index);
 });
}
export const SUBSCRIPTION_PLANS=Object.freeze([
  Object.freeze({id:'review30',tier:'plus',name:'Plus',quantity:0,amountKzt:3000,durationDays:30,dailyTests:5}),
  Object.freeze({id:'pro30',tier:'pro',name:'Pro',quantity:0,amountKzt:4900,durationDays:30,dailyTests:10})
]);
export const PACKAGES=Object.freeze([
  {id:'single',quantity:1,amountKzt:200},
  {id:'five',quantity:5,amountKzt:800},
  {id:'ten',quantity:10,amountKzt:1400},
  {id:'twenty',quantity:20,amountKzt:2400},
  ...DUEL_TICKET_PACKAGES,
  ...SUBSCRIPTION_PLANS
].map(p=>p.tickets?p:Object.freeze({...p,unitKzt:p.quantity?p.amountKzt/p.quantity:0,discount:p.quantity?100-p.amountKzt/(200*p.quantity)*100:0})));
export const paymentStatus=(s,packageId)=>s==='approved'&&duelTicketOffer(packageId)?'Билеттер қосылды':({pending:'Төлем күтілуде',submitted:'Растау күтілуде',approved:'Тесттер қосылды',rejected:'Расталмады',canceled:'Жабылды'}[s]||s);
export function paymentCode(random=crypto){const bytes=new Uint8Array(8);random.getRandomValues(bytes);return 'TP-'+Array.from(bytes,b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');}
export function normalizeBankReference(value){const reference=String(value||'').replace(/[\s-]/g,'').toUpperCase();if(!/^[A-Z0-9]{6,40}$/.test(reference))throw new Error('Kaspi чегіндегі операция нөмірін толық енгізіңіз.');return reference;}
export function purchasedCreditIds(purchases){return purchases.flatMap(p=>Number.isInteger(p.quantity)&&[1,5,10,20].includes(p.quantity)&&/^TP-[A-HJ-NP-Z2-9]{8}$/.test(p.id)?Array.from({length:p.quantity},(_,i)=>`${p.id}_${i}`):[]);}
export function formatKzt(value){return new Intl.NumberFormat('kk-KZ').format(value)+' ₸';}
