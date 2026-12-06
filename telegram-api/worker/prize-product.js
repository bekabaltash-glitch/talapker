const PRIZE_STORE_PATHS=new Map([
 ['kaspi.kz',/^\/shop\/(?:[a-z0-9-]+\/)?p\/[a-z0-9-]+\/?$/i],
 ['sulpak.kz',/^\/(?:kz\/)?g\/[^/]+\/?$/i],
 ['technodom.kz',/^\/(?:kk\/|kz\/|ru\/)?p\/[^/]+\/?$/i]
]);
const PRIZE_PAGE_LIMIT=4*1024*1024;

export function prizeProductUrl(value){
 if(typeof value!=='string'||value.length>1600)return null;
 try{
  const url=new URL(value.trim());
  const storefront=PRIZE_STORE_PATHS.get(url.hostname.replace(/^www\./,''));
  if(url.protocol!=='https:'||url.port||url.username||url.password||/%2f|%5c/i.test(url.pathname)||!storefront?.test(url.pathname))return null;
  url.hash='';url.search='';
  return url;
 }catch{return null;}
}

const prizeEntities={amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' ',mdash:'—',ndash:'–'};
function prizeDecode(text){
 return text.replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt|nbsp|mdash|ndash);/gi,(entity,key)=>{
  if(key[0]!=='#')return prizeEntities[key.toLowerCase()]??entity;
  const code=key[1].toLowerCase()==='x'?parseInt(key.slice(2),16):Number(key.slice(1));
  return code>0&&code<=0x10ffff?String.fromCodePoint(code):'';
 });
}
function prizeText(value){
 return typeof value==='string'?prizeDecode(value).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim():'';
}
function prizeAttributes(tag){
 return Object.fromEntries(Array.from(tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g),
  ([,key,double,single,bare])=>[key.toLowerCase(),double??single??bare]));
}
function prizeJsonLd(value){
 const stack=[value];
 while(stack.length){
  const entry=stack.pop();
  if(Array.isArray(entry)){stack.push(...entry.slice(0,100).reverse());continue;}
  if(!entry||typeof entry!=='object')continue;
  const types=Array.isArray(entry['@type'])?entry['@type']:[entry['@type']];
  if(types.some(type=>typeof type==='string'&&/(?:^|\/)Product$/.test(type)))return entry;
  stack.push(entry['@graph'],entry.mainEntity);
 }
 return null;
}
function prizeImage(value,base){
 const first=Array.isArray(value)?value[0]:value;
 const candidate=typeof first==='string'?first:first?.contentUrl||first?.url;
 if(typeof candidate!=='string'||!candidate)return '';
 try{
  const url=new URL(prizeDecode(candidate),base);
  return url.protocol==='https:'&&url.hostname.includes('.')&&!url.username&&!url.password&&!url.port&&url.href.length<=1600?url.href:'';
 }catch{return '';}
}
function kaspiPrize(body){
 const payload=body.match(/BACKEND\.components\.item\s*=\s*(\{[\s\S]*\})\s*;?\s*$/)?.[1];
 if(!payload)return null;
 try{
  const item=JSON.parse(payload);
  const features=(item.specifications||[]).flatMap(group=>group?.features||[])
   .filter(feature=>feature?.visible!==false&&feature?.featureValues?.length)
   .sort((a,b)=>Number(!!b.important)-Number(!!a.important));
  return {name:item.card?.title,additionalProperty:features.map(feature=>({
   name:feature.name,value:feature.featureValues.map(entry=>entry?.value).filter(value=>value!=null).join(', ')
  }))};
 }catch{return null;}
}
function sulpakPrize(html){
 const properties=[];
 const rows=html.matchAll(/<div class="product__main-prop-name">([\s\S]*?)<\/div>\s*<div class="product__main-prop-value">([\s\S]*?)<\/div>/gi);
 for(const [,name,value] of rows){
  properties.push({name,value});
  if(properties.length>=12)break;
 }
 return {additionalProperty:properties};
}
function prizeSpecs(product){
 const lines=[];
 for(const property of Array.isArray(product?.additionalProperty)?product.additionalProperty.slice(0,16):[]){
  const name=prizeText(property?.name);
  const value=typeof property?.value==='number'?String(property.value):prizeText(property?.value);
  if(name&&value)lines.push(name+': '+value);
  if(lines.join('\n').length>=295)break;
 }
 return lines;
}
export function prizeProductMetadata(html,url){
 const meta=new Map();
 for(const [tag] of html.matchAll(/<meta\b(?:"[^"]*"|'[^']*'|[^'">])*?>/gi)){
  const {property,name,itemprop,content}=prizeAttributes(tag);
  const key=(property||name||itemprop||'').toLowerCase();
  if(content&&!meta.has(key))meta.set(key,content);
 }
 let product=null,retailProduct=null;
 for(const [,attrs,body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
  if(!product&&prizeDecode(prizeAttributes(attrs).type||'').toLowerCase()==='application/ld+json'){
   try{product=prizeJsonLd(JSON.parse(body.trim()));}catch{}
  }
  if(!retailProduct&&url.hostname.replace(/^www\./,'')==='kaspi.kz')retailProduct=kaspiPrize(body);
 }
 if(url.hostname.replace(/^www\./,'')==='sulpak.kz')retailProduct=sulpakPrize(html);
 const title=prizeText(product?.name||retailProduct?.name||meta.get('og:title')||meta.get('twitter:title')).slice(0,80);
 const imageUrl=prizeImage(product?.image,url)||prizeImage(meta.get('og:image:secure_url')||meta.get('og:image')||meta.get('twitter:image'),url);
 const description=prizeText(product?.description||meta.get('og:description')||meta.get('description'));
 const specs=prizeSpecs(product?.additionalProperty?.length?product:retailProduct);
 const details=(specs.length?[...specs,description.slice(0,120)]:[description]).filter(Boolean).join('\n').slice(0,400);
 return title&&(imageUrl||details)?{title,imageUrl,description:details,productUrl:url.href}:null;
}
export async function loadPrizeProduct(initialUrl,fetchPage=fetch){
 const signal=AbortSignal.timeout(7500);
 let url=initialUrl;
 for(let redirect=0;redirect<4;redirect++){
  const result=await fetchPage(url.href,{redirect:'manual',headers:{Accept:'text/html,application/xhtml+xml'},signal});
  if([301,302,303,307,308].includes(result.status)){
   const location=result.headers.get('location');
   await result.body?.cancel();
   if(!location)return null;
   url=prizeProductUrl(new URL(location,url).href);
   if(!url)return null;
   continue;
  }
  if(!result.ok||!/^text\/html\b|^application\/xhtml\+xml\b/i.test(result.headers.get('content-type')||'')||!result.body){
   await result.body?.cancel();
   return null;
  }
  const reader=result.body.getReader(),decoder=new TextDecoder();
  let html='',size=0;
  for(;;){
   const {value,done}=await reader.read();
   if(done)break;
   if(size+value.byteLength>PRIZE_PAGE_LIMIT){
    html+=decoder.decode(value.subarray(0,PRIZE_PAGE_LIMIT-size),{stream:true});
    await reader.cancel();
    break;
   }
   size+=value.byteLength;
   html+=decoder.decode(value,{stream:true});
  }
  return prizeProductMetadata(html+decoder.decode(),url);
 }
 return null;
}
