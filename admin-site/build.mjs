import {cp, mkdir, readFile, writeFile} from 'node:fs/promises';
const project=new URL('./',import.meta.url);
const hosted=process.argv.includes('--hosted');
const dist=new URL(hosted?'dist/hosted/':'dist/',project);
await mkdir(new URL('shared/',dist),{recursive:true});
for(const file of ['index.html','admin.css','entry.js','admin.js','data.js','demo.js','arena-quality.js','arena-catalog.js']){
  await cp(new URL(file,project),new URL(file,dist));
}
await cp(new URL('../miniapp/prize-photos/',project),new URL('prize-photos/',dist),{recursive:true});
await writeFile(new URL('runtime.js',dist),'export const hosted = '+hosted+';\n');
const shared=['news','model','specification-2026','topic-metrics','cloud','coins','firebase-config','telegram-config','payment-model','subscription','support-cloud','prize-model','admin-metrics-model','admin-metrics-cloud','admin-metrics-view','profile-combinations'];
for(const name of shared){
  const source=new URL('../miniapp/'+name+'.js',project);
  const dest=new URL('shared/'+name+'.js',dist);
  if(hosted&&name==='cloud'){
    const code=await readFile(source,'utf8');
    await writeFile(dest,code.replaceAll('inMemoryPersistence','browserSessionPersistence'));
  }else await cp(source,dest);
}

const bank=new URL('../miniapp/data/',project);
const {subjects}=JSON.parse(await readFile(new URL('catalog.json',bank),'utf8'));
const topics=Object.fromEntries(await Promise.all(Object.keys(subjects).map(async id=>{
  const questions=JSON.parse(await readFile(new URL(id+'.json',bank),'utf8'));
  return [id,[...new Set(questions.filter(q=>!q.mixedTopics&&typeof q.topic==='string').map(q=>q.topic))].sort()];
})));
await writeFile(new URL('topic-catalog.js',dist),'export const topicCatalog = '+JSON.stringify(topics)+';\n');
