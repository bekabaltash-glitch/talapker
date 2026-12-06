export function motionAllowed(env,enabled=true){return enabled!==false&&!env.matchMedia?.('(prefers-reduced-motion: reduce)').matches;}

export function createFeedback(env,isEnabled){
 let last=-Infinity;
 return kind=>{
  if(!motionAllowed(env,isEnabled())||Date.now()-last<180)return false;
  const app=env.Telegram?.WebApp,api=app?.HapticFeedback;
  if(!api||app.platform==='unknown'||app.isVersionAtLeast&&!app.isVersionAtLeast('6.1'))return false;
  try{if(kind==='success')api.notificationOccurred('success');else api.impactOccurred('light');last=Date.now();return true;}catch{return false;}
 };
}

export function roadmapCurve(input){
 const points=input.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));
 if(!points.length)return '';
 const round=n=>Math.round(n*10)/10;
 return points.reduce((d,p,i)=>{if(!i)return `M ${round(p.x)} ${round(p.y)}`;const previous=points[i-1],mid=round((previous.y+p.y)/2);return d+` C ${round(previous.x)} ${mid}, ${round(p.x)} ${mid}, ${round(p.x)} ${round(p.y)}`;},'');
}

export function paintRoadmap(root,currentLevel){
 const stage=root?.querySelector('.roadmap'),svg=stage?.querySelector('.roadmap-track');
 if(!stage||!svg)return;
 const box=stage.getBoundingClientRect();if(!box.width||!box.height)return;
 const points=[...stage.querySelectorAll('.level-node')].map(node=>{const rect=node.getBoundingClientRect();return {x:rect.left+rect.width/2-box.left,y:rect.top+rect.height/2-box.top};});
 svg.setAttribute('viewBox',`0 0 ${box.width} ${box.height}`);
 svg.querySelector('.road-track-base').setAttribute('d',roadmapCurve(points));
 const done=svg.querySelector('.road-track-done');done.setAttribute('d',roadmapCurve(points.slice(0,Math.min(points.length,currentLevel))));
 try{done.style.setProperty('--trail-length',String(done.getTotalLength()));}catch{}
}

export function levelMedal(level,preview=false){
 const value=Number(level),n=Number.isFinite(value)?Math.max(1,Math.floor(value)):1;
 return `<div class="level-medal ${preview?'level-medal-preview':''}" role="img" aria-label="${n}-деңгей белгісі"><span class="medal-ray" aria-hidden="true"></span><span class="medal-ring" aria-hidden="true"></span><span class="medal-face"><strong>${n}</strong><small>деңгей</small></span><span class="medal-star" aria-hidden="true">✦</span></div>`;
}

export function celebrationSparks(){return `<span class="level-sparks" aria-hidden="true">${[-130,-90,-45,30,85,135].map((angle,i)=>`<i style="--angle:${angle}deg;--flight:${82+i%3*23}px;--delay:${i*45}ms"></i>`).join('')}</span>`;}

export function affectionParticles(kind){
 const heart='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20 3.5 12a5.2 5.2 0 0 1 7.4-7.3L12 6l1.1-1.3a5.2 5.2 0 0 1 7.4 7.3Z" fill="currentColor"/></svg>';
 return `<span class="pet-particles" aria-hidden="true">${[-58,12,61].map((x,i)=>`<i style="--drift:${x}px;--delay:${i*130}ms">${kind==='feed'?'✦':heart}</i>`).join('')}</span>`;
}
