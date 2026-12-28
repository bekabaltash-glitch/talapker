const subscriptionDayMs=86400000;
export const REFERRAL_PLUS_FRIENDS=10;
export const REFERRAL_PLUS_DAYS=30;

// Pro time is used first. An upgrade pauses Plus and resumes it after Pro ends.
// Keep in sync with the server's subscription.js. Purchases have immutable price and quantity.
export function subscriptionEntitlement(purchases,exchanges,now=Date.now(),referralPlusAt=0,manualGrants=[]){
 const grants=new Map();
 const validTime=at=>Number.isSafeInteger(at)&&at>0&&at<=now;
 for(const {id,quantity,amountKzt,at} of purchases){
  if(quantity!==0||!/^TP-[A-HJ-NP-Z2-9]{8}$/.test(id)||!validTime(at))continue;
  // Include historical list prices for existing receipts and renewals.
  if([1000,2990,3000].includes(amountKzt))grants.set(id,{at,tier:'plus',days:30});
  if([2000,4900].includes(amountKzt))grants.set(id,{at,tier:'pro',days:30});
 }
 for(const {id,kind,status,cost,at} of exchanges){
  if(kind==='review7'&&status==='fulfilled'&&[210,250].includes(cost)&&/^[a-f0-9-]{36}$/.test(id)&&validTime(at)){
   grants.set('coin_'+id,{at,tier:'plus',days:7});
  }
 }
 if(validTime(referralPlusAt))grants.set('referralPlus',{at:referralPlusAt,tier:'plus',days:REFERRAL_PLUS_DAYS});
 for(const {id,tier,days,at} of manualGrants){
  if(/^[a-f0-9-]{36}$/.test(id)&&['plus','pro'].includes(tier)&&Number.isInteger(days)&&days>=1&&days<=90&&validTime(at)){
   grants.set('manual_'+id,{at,tier,days});
  }
 }
 const remaining={plus:0,pro:0};
 let cursor=0,expiresAt=0;
 const advance=at=>{
  let elapsed=at-cursor;
  const proUsed=Math.min(remaining.pro,elapsed);
  remaining.pro-=proUsed;
  elapsed-=proUsed;
  remaining.plus=Math.max(0,remaining.plus-elapsed);
  cursor=at;
 };
 for(const grant of [...grants.values()].sort((a,b)=>a.at-b.at)){
  advance(grant.at);
  remaining[grant.tier]+=grant.days*subscriptionDayMs;
  expiresAt=cursor+remaining.plus+remaining.pro;
 }
 advance(now);
 const tier=remaining.pro?'pro':remaining.plus?'plus':null;
 return {
  tier,expiresAt,tierExpiresAt:tier==='pro'?now+remaining.pro:tier?expiresAt:0,
  dailyLimit:tier==='pro'?10:tier==='plus'?5:0
 };
}

export function subscriptionExpiry(purchases,exchanges,now=Date.now()){
 return subscriptionEntitlement(purchases,exchanges,now).expiresAt;
}
