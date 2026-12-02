const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const LIVE_SECONDS=30;
export const validLiveCode=code=>typeof code==='string'&&/^[A-HJ-NP-Z2-9]{8}$/.test(code);
export function newLiveCode(bytes=crypto.getRandomValues(new Uint8Array(8))){
 return Array.from(bytes,b=>alphabet[b&31]).join('');
}
export const liveMillis=value=>value?.toMillis?.()??null;
export function liveRanking(players,rounds){
 const rows=new Map(players.map(p=>[p.id,{...p,score:0,correct:0}]));
 for(const round of rounds){
  for(const answer of round.answers){
   const player=rows.get(answer.id);
   const answeredAt=liveMillis(answer.answeredAt),openedAt=liveMillis(round.openedAt);
   if(answeredAt===null||openedAt===null)continue;
   const elapsed=answeredAt-openedAt;
   if(!player||answer.choice!==round.correct||elapsed<0||elapsed>=LIVE_SECONDS*1000)continue;
   player.correct++;
   player.score+=500+Math.floor(500*(1-elapsed/(LIVE_SECONDS*1000)));
  }
 }
 let rank=0,priorScore;
 return [...rows.values()].sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,'kk')).map((player,index)=>{
  if(player.score!==priorScore){rank=index+1;priorScore=player.score;}
  return {...player,rank};
 });
}
