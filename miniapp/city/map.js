import {buildings} from './model.js';

// Local coordinates share the same 2:1 isometric projection for roads, walls and roofs.
function block(w,h,x,y,roof,left,right){
 return `<g transform="translate(${x} ${y})">
 <path fill="${left}" d="M-${w} 0 0 ${w/2}v-${h}l-${w} -${w/2}Z"/>
 <path fill="${right}" d="M${w} 0 0 ${w/2}v-${h}l${w} -${w/2}Z"/>
 <path fill="${roof}" d="M0 ${-h-w/2} ${w} -${h} 0 ${-h+w/2} -${w} -${h}Z"/></g>`;
}
const palette=['#ffcf90','#8be6ff','#ffc189','#c8a9ff','#ffa6bd','#ffd574','#ff9261','#74f6d7','#fff6c7'];
function tower(i){
 const c=palette[i],h=[39,23,27,42,17,46,22,30,58][i];
 let body=block(30,5,0,0,c,'#477273','#29445a');
 if(i===4)return body+`<ellipse cy="-13" rx="26" ry="14" fill="#be658d"/>
 <ellipse cy="-19" rx="26" ry="14" fill="#ffccd5"/><ellipse cy="-19" rx="20" ry="10" fill="#302543"/>
 <ellipse cy="-16" rx="15" ry="6" fill="#80bf9d"/><path d="M-21 -25v-11h9m33 11v-11h-9" fill="none" stroke="#fff4ce" stroke-width="3"/>`;
 for(let y=5;y<h;y+=8){
  body+=block(21,8,0,-y,'#afdede','#568097','#314568');
  body+=block(22,2,0,-y-5,c,c,'#596b97');
  body+=`<path d="M-17 ${-y-2}l15 7.5m5 0 15-7.5" stroke="#fcffc9" stroke-width="2" stroke-dasharray="3 2"/>`;
 }
 const y=5+Math.ceil((h-5)/8)*8;
 body+=block(23,3,0,-y,'#edf7df',c,'#7ab3b4');
 const cap=y+4;
 if(i===0||i===7)body+=`<path d="M-23 -${cap} 0 -${cap+19} 23 -${cap} 0 -${cap-11}Z" fill="${c}"/><path d="M0 -${cap+19} 23 -${cap} 0 -${cap-11}Z" fill="#478c8c"/><path d="M0 -${cap+15}v-13h10l-3 4 3 3H0" stroke="#ffe2ab" fill="#ffe2ab"/>`;
 else if(i===3||i===8)body+=`<circle cy="-${cap+5}" r="12" fill="${c}"/><ellipse cy="-${cap+5}" rx="21" ry="5" fill="none" stroke="#fff" transform="rotate(-32 0 -${cap+5})"/>`;
 else if(i===1||i===5)body+=block(15,6,0,-cap,c,'#85c6be','#487087')+block(9,5,0,-cap-6,'#fffbd4',c,'#57819b');
 else body+=`<path d="M-16 -${cap}l16 8 16-8" fill="none" stroke="${c}" stroke-width="8" stroke-dasharray="6 3"/><path d="M0 -${cap}v-14" stroke="#fff" stroke-width="2"/><circle cy="-${cap+14}" r="5" fill="${c}"/>`;
 return body;
}
const lots=[[0,0,3],[0,1,1],[1,0,5],[0,2,2],[1,1,0],[2,0,7],[1,2,4],[2,1,6],[2,2,8]];
export function cityMap(level,monument,selected,visit=false){
 let scene='';
 for(const [a,b,i] of lots){
  const x=200+(a-b)*64,y=102+(a+b)*33;
  const open=i===8?monument:level>=buildings[i].need;
  const id=i===8?'museum':buildings[i].id;
  const chosen=!visit&&selected===id;
  const tile=block(59,12,0,10,chosen?'#ffcf90':open?'#508996':'#41516a','#304863','#1d2d49')+
   block(50,4,0,6,chosen?'#528571':open?'#2b656b':'#2d3c54','#2b4b60','#192e4c');
  const trees=[-35,35].map(dx=>`<path d="M${dx} 7v-13" stroke="#b69c74" stroke-width="3"/><path d="M${dx-6} 0l6-18 6 18-6 3z" fill="${dx>0?'#71cf9e':'#408b84'}"/>`).join('');
  scene+=`<g transform="translate(${x} ${y})" ${visit?'':`data-action="city-select" data-id="${id}" class="city-lot"`}>${tile}${trees}
    ${open?tower(i):`<path d="M0-16 32 0 0 16-32 0Z" fill="none" stroke="#8196ae" stroke-dasharray="3 3"/>
    <path d="M-5 -5v-4a5 5 0 0 1 10 0v4" fill="none" stroke="#bdcbdc" stroke-width="2"/><rect x="-8" y="-5" width="16" height="12" rx="3" fill="#c8d4df"/><circle r="2" fill="#465979"/>`}
    <text y="24" fill="${chosen?'#172c31':'#f1fbff'}" font-size="11" text-anchor="middle" font-weight="800">${i===8?'✦':'0'+(i+1)}</text>
   </g>`;
 }
 return `<svg class="city-map" viewBox="0 0 400 291" aria-hidden="true">
 <ellipse cx="200" cy="177" rx="196" ry="102" stroke="#a8effb33" fill="none" stroke-dasharray="3 7"/>
 <ellipse cx="200" cy="183" rx="136" ry="68" fill="#11192e" opacity=".68"/>
 ${scene}</svg>`;
}
