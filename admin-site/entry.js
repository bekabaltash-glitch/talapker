import {hosted} from './runtime.js';
const app=document.querySelector('#app');
function gate(message=''){
 app.innerHTML='<main class="gate"><form class="gate-card" id="signin"><div class="brand"><b>T</b>TALAPKER</div><h1>Басқару орталығы</h1><label>Логин<input name="login" autocomplete="username" autocapitalize="none" required maxlength="64"></label><label>Пароль<input name="password" type="password" autocomplete="current-password" required maxlength="256"></label><button class="primary">Кіру →</button><p role="alert"></p></form></main>';
 app.querySelector('[role=alert]').textContent=message;
}
async function showSession(session){
 const {start}=await import('./admin.js');
 await start(session);
 setTimeout(()=>location.reload(),Math.max(0,session.end-Date.now()));
}
async function openSite(){
 if(hosted){
  const {hostedSession}=await import('./data.js');
  const session=await hostedSession();
  if(session)await showSession(session);
  else gate();
  return;
 }
 const res=await fetch('/auth/session');
 if(res.status===401){gate();return;}
 if(!res.ok)throw Error('Сессияны тексеру мүмкін болмады.');
 const session=await res.json();
 await showSession(session);
}
document.addEventListener('submit',async event=>{
 const form=event.target;
 if(form.id!=='signin')return;
 event.preventDefault();
 const submit=form.querySelector('button'),msg=form.querySelector('[role=alert]');
 submit.disabled=true;msg.textContent='';
 try{
  if(hosted){
   const {hostedSession}=await import('./data.js');
   const credentials=Object.fromEntries(new FormData(form));
   form.elements.password.value='';
   await showSession(await hostedSession(credentials));
   return;
  }
  const res=await fetch('/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
  if(!res.ok){
   msg.textContent=res.status===429?'Бір минуттан кейін қайта кіріңіз.':res.status===401?'Логин немесе пароль қате.':'Кіру сервері қолжетімсіз.';
   form.elements.password.value='';form.elements.password.focus();return;
  }
  form.elements.password.value='';
  await openSite();
 }catch(error){
  const invalid=['auth/invalid-credential','auth/user-disabled','auth/wrong-password','auth/user-not-found'];
  msg.textContent=invalid.includes(error.code)||error.message==='Логин немесе пароль қате.'
   ?'Логин немесе пароль қате.':error.code==='auth/too-many-requests'
    ?'Кейінірек қайталап көріңіз.':'Кіру орындалмады. Қайта кіріңіз.';
  form.elements.password.value='';form.elements.password.focus();
 }
 finally{submit.disabled=false;}
});
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
openSite().catch(()=>gate('Кіру сервері қолжетімсіз.'));
