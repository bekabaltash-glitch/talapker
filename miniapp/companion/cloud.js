import {doc,getDocFromServer,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js';
import {restoreState} from './model.js';
import {mergeLegacyCompanion,replayCompanionActions} from './sync.js';

function snapshotState(snapshot){
 if(!snapshot.exists())return null;
 try{return restoreState(JSON.parse(snapshot.data().state));}catch{return null;}
}

export async function exchangeCompanion(connection,uid,{seed,stream,entries}){
 const checkOwner=()=>{
  if(connection.currentUser()?.uid!==uid)throw new Error('Telegram account changed');
 };
 checkOwner();
 const ref=doc(connection.db,'members',uid,'preferences','miu');
 if(!entries.length&&!seed){
  const snapshot=await getDocFromServer(ref);
  checkOwner();
  return snapshotState(snapshot);
 }
 const receipt=entries.length?doc(connection.db,'members',uid,'miuSync',stream):null;
 return runTransaction(connection.db,async tx=>{
  checkOwner();
  const snapshot=await tx.get(ref);
  const confirmed=receipt?(await tx.get(receipt)).data()?.through||0:0;
  const fresh=entries.filter(entry=>entry.seq>confirmed);
  const persisted=snapshotState(snapshot);
  const imported=!!seed&&snapshot.data()?.legacyImported!==true;
  const base=imported?mergeLegacyCompanion(persisted,seed):persisted||restoreState(null);
  const next=replayCompanionActions(base,fresh.map(entry=>entry.action));
  checkOwner();
  if(imported||next!==base||!snapshot.exists()&&fresh.length){
   tx.set(ref,{state:JSON.stringify(next),legacyImported:imported||snapshot.data()?.legacyImported===true,updatedAt:serverTimestamp()});
  }
  if(fresh.length)tx.set(receipt,{through:fresh.at(-1).seq,updatedAt:serverTimestamp()});
  return next;
 });
}
