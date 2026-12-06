const competitionKinds=['mix','sprint'];
const awardDayMillis=86400000;

export function closedCompetitionBoards(now=Date.now()){
 const day=Math.floor((now+18000000)/awardDayMillis);
 const weekStart=day-(day+3)%7;
 const date=new Date(day*awardDayMillis);
 const monthStart=offset=>Date.UTC(date.getUTCFullYear(),date.getUTCMonth()-offset,1)/awardDayMillis;
 // Include the preceding cycle as well so an interrupted job can catch up.
 const periods=[
  ['week',weekStart-7,30],['week',weekStart-14,30],
  ['month',monthStart(1),100],['month',monthStart(2),100]
 ];
 return periods.flatMap(([period,start,points])=>competitionKinds.map(kind=>({id:kind+'_'+period+'_'+start,points})));
}

export async function settleCompetitionAwards(db,serverTimestamp,now=Date.now()){
 for(const {id,points} of closedCompetitionBoards(now)){
  const board=db.collection('arenaRankings').doc(id);
  await db.runTransaction(async tx=>{
   if((await tx.get(board)).exists)return;
   const [winner]= (await tx.get(board.collection('rankEntries').orderBy('rank','desc').limit(1))).docs;
   if(!winner||winner.data().score<=0)return;
   const member=db.collection('members').doc(winner.id);
   const wallet=member.collection('coins').doc('wallet'),eventId='competition_'+id;
   const event=member.collection('coinEvents').doc(eventId);
   const [previous,ledger]=await Promise.all([tx.get(wallet),tx.get(event)]);
   const prior=previous.data()||{balance:0,earned:0,spent:0};
   const time=serverTimestamp(),{score,seconds}=winner.data();
   if(!ledger.exists){
    tx.set(event,{kind:'competition',delta:points,sourceId:id,createdAt:time});
    tx.set(wallet,{balance:prior.balance+points,earned:prior.earned+points,spent:prior.spent,lastEventId:eventId,updatedAt:time});
   }
   tx.set(board,{winner:winner.id,score,seconds,points,settledAt:time});
  });
 }
}
