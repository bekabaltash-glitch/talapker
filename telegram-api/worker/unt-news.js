// Read only the centre's public Kazakh-language UNT category.
const archive='https://testcenter.kz/?page_id=22666&category=%25d2%25b1%25d0%25b1%25d1%2582&lang=kk';
const months='января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
const plain=s=>s.replace(/<[^>]*>/g,' ').replace(/&(?:amp|#038);/g,'&').replace(/&quot;/g,'"')
 .replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();

export function parseNews(html){
 const items=[];
 for(const card of html.split(/<div class="card h-100">/).slice(1,13)){
  if(!/class="post-category">\s*ҰБТ\s*</.test(card))continue;
  const date=card.match(/class="post-date">\s*(\d{1,2})\s+([а-я]+),?\s+(\d{4})/i);
  const heading=card.match(/class="card-title">\s*<a href="([^"]+)">([\s\S]*?)<\/a>/);
  if(!date||!heading)continue;
  const month=months.indexOf(date[2].toLowerCase());
  if(month<0)continue;
  const at=Date.UTC(+date[3],month,+date[1]);
  let url;
  try{url=new URL(plain(heading[1]));}catch{continue;}
  const slug=url.searchParams.get('custom_news_section');
  if(url.origin!=='https://testcenter.kz'||!slug||slug.length>180)continue;
  const title=plain(heading[2]).replace(/^[^\p{L}\p{N}]+/u,'').slice(0,180);
  if(!title)continue;
  items.push({title,at,source:'https://testcenter.kz/?custom_news_section='+encodeURIComponent(slug)+'&lang=kk'});
 }
 return items;
}
let cached=[],refreshAt=0,loading;
async function refresh(){
 try{
  const res=await fetch(archive,{signal:AbortSignal.timeout(7000)});
  if(!res.ok)throw Error();
  const items=parseNews(await res.text());
  if(!items.length)throw Error();
  cached=items;
  refreshAt=Date.now()+30*60000;
 }catch{
  refreshAt=Date.now()+120000;
 }finally{loading=null;}
}
export async function untNews(){
 if(Date.now()>=refreshAt)await (loading??=refresh());
 return cached;
}
