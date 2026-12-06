export const COMBINATIONS = [
  ['mathematics', 'informatics'], ['mathematics', 'physics'], ['mathematics', 'geography'],
  ['biology', 'chemistry'], ['biology', 'geography'], ['foreignLanguage', 'worldHistory'],
  ['geography', 'foreignLanguage'], ['worldHistory', 'law'], ['worldHistory', 'geography'],
  ['kazakhLanguage', 'kazakhLiterature'], ['russianLanguage', 'russianLiterature'], ['chemistry', 'physics'],
];

export const profileId=pair=>Array.isArray(pair)?pair.join('_'):'';
export const profilePair=id=>COMBINATIONS.find(pair=>profileId(pair)===id);
const almatyDate=milliseconds=>new Date(milliseconds+5*60*60*1000);
function profileMonth(milliseconds){
 const date=almatyDate(milliseconds);
 return date.getUTCFullYear()*12+date.getUTCMonth();
}
export function profileLocked(changedAt,now=Date.now()){
 return Number.isFinite(changedAt)&&profileMonth(changedAt)>=profileMonth(now);
}
export function nextProfileChange(changedAt){
 const date=almatyDate(changedAt);
 const next=Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,1);
 return new Intl.DateTimeFormat('kk-KZ',{day:'numeric',month:'long',timeZone:'UTC'}).format(next);
}
