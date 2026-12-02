import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.js';
import {loadPrizeProduct,prizeProductMetadata,prizeProductUrl} from './prize-product.js';

const url=prizeProductUrl('https://kaspi.kz/shop/p/example-123/?m=456#details');
const product={card:{title:'Ноутбук Example'},specifications:[{features:[
 {name:'Память',important:true,featureValues:[{value:'16 ГБ'}]},
 {name:'Цвет',featureValues:[{value:'бордовый'}]}
]}]};
const html='<meta property="og:image" content="https://resources.cdn-kaspi.kz/photo.jpg">'+
 '<meta content="Металлический корпус" property="og:description">'+
 '<script>BACKEND.state.productId = "123"; BACKEND.components.item = '+JSON.stringify(product)+'</script>';

test('Kaspi product import uses the product name, photo, and displayed specifications',()=>{
 assert.deepEqual(prizeProductMetadata(html,url),{
  title:'Ноутбук Example',imageUrl:'https://resources.cdn-kaspi.kz/photo.jpg',
  description:'Память: 16 ГБ\nЦвет: бордовый\nМеталлический корпус',productUrl:url.href
 });
});
test('metadata from another store accepts JSON-LD graphs and resolves relative images',()=>{
 const url=prizeProductUrl('https://www.sulpak.kz/g/product-123');
 const json={'@graph':[{'@type':'BreadcrumbList'},{'@type':'Product',name:'Ноутбук &amp; аксессуары',
  image:[{'contentUrl':'/img/product.jpg'}],description:'<p>SSD 512 ГБ</p>',
  additionalProperty:[{name:'Экран',value:'14″'}]}]};
 assert.deepEqual(prizeProductMetadata('<script type="application/ld&#x2B;json">'+JSON.stringify(json)+'</script>',url),{
  title:'Ноутбук & аксессуары',imageUrl:'https://www.sulpak.kz/img/product.jpg',
  description:'Экран: 14″\nSSD 512 ГБ',productUrl:url.href
 });
});
test('the importer only follows allowed storefront product pages',async()=>{
 assert.equal(url.href,'https://kaspi.kz/shop/p/example-123/');
 assert.equal(prizeProductUrl('https://kaspi.kz/shop/c/smartphones/'),null);
 assert.equal(prizeProductUrl('https://example.com/shop/p/example-123/'),null);
 const visited=[];
 const get=async address=>{
  visited.push(address);
  return new Response(null,{status:302,headers:{Location:'https://example.com/shop/p/example-123/'}});
 };
 assert.equal(await loadPrizeProduct(url,get),null);
 assert.deepEqual(visited,[url.href]);
});
test('a verified administrator can import metadata and a signed-in student cannot fetch product pages',async()=>{
 const original=globalThis.fetch,project='talapker-mini-20261028',admin='tg_b8bb23e5933312e135d9748161988d02';
 const calls=[];
 globalThis.fetch=async address=>{
  calls.push(address);
  if(address.startsWith('https://identitytoolkit.googleapis.com/'))return Response.json({users:[{localId:admin}]});
  return new Response(html,{headers:{'Content-Type':'text/html'}});
 };
 const request=uid=>new Request('https://fixture.test/api/prize-product',{method:'POST',body:JSON.stringify({
  idToken:'e30.'+Buffer.from(JSON.stringify({user_id:uid,aud:project,telegram:true})).toString('base64url')+'.fixture',
  url:url.href
 })});
 try{
  const nonAdmin=await worker.fetch(request('tg_'+'f'.repeat(32)),{});
  assert.equal(nonAdmin.status,403);
  assert.equal(calls.length,0);
  const result=await worker.fetch(request(admin),{});
  assert.equal(result.status,200);
  assert.match((await result.json()).description,/16 ГБ/);
  assert.equal(calls.at(-1),url.href);
 }finally{globalThis.fetch=original;}
});
