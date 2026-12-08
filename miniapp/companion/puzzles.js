import {PUZZLE_ROUNDS,shuffle} from './model.js';

export const PUZZLES=Object.freeze({
 pattern:{title:'Заңдылықты тап',description:'Сан қатарының келесі мүшесін тап',symbol:'layers',sample:'2 · 4 · 8 · ?'},
 word:{title:'Сөз құрастыр',description:'Сипаттамаға сай қазақша сөз құра',symbol:'book',sample:'Ә · Р · І · П'},
 sum:{title:'Дәл қосынды',description:'Нысанаға тең үш санды таңда',symbol:'target',sample:'7 + 6 + 5'}
});

const WORDS=[
 ['ДӘПТЕР','Жазуға арналған, беттері тігілген қағаз.'],
 ['ҚАРЫНДАШ','Ішінде графиті бар, ізі өшірілетін жазу құралы.'],
 ['КҮНТІЗБЕ','Айлар мен күндердің реті көрсетілетін кесте.'],
 ['ЖҰЛДЫЗ','Өзінен жарық шығаратын аспан денесі.'],
 ['ТЕҢДЕУ','Белгісіз саны бар математикалық теңдік.'],
 ['СӨЗДІК','Сөздердің мағынасы немесе аудармасы жазылған жинақ.'],
 ['ӨЗЕН','Белгілі арнамен ағатын табиғи су ағыны.'],
 ['БҰЛТ','Аспанда қалқып жүретін су тамшыларының немесе мұз кристалдарының жиынтығы.'],
 ['МҰХИТ','Құрлықтарды бөліп жатқан ең ірі тұзды су кеңістігі.'],
 ['МҰЗДЫҚ','Құрлықта жиналған, баяу қозғалатын қалың мұз массасы.'],
 ['ШАҢЫРАҚ','Киіз үйдің уықтары бекітілетін дөңгелек төбесі.'],
 ['ДОМБЫРА','Екі ішекті, шертпелі қазақтың ұлттық аспабы.'],
 ['КЕРЕГЕ','Киіз үйдің жазылып-жиналатын тор көз қабырғасы.'],
 ['ЖАҢБЫР','Бұлттан жерге су тамшылары түрінде түсетін жауын-шашын.'],
 ['СЫЗҒЫШ','Түзу сызық сызуға және ұзындық өлшеуге арналған құрал.']
];

function patterns(random){
 const base=2+Math.floor(random()*8),step=2+Math.floor(random()*4),ratio=2+Math.floor(random()*2);
 const shapes=[
  [[base,base+step,base+step*2,base+step*3,base+step*4],`Әр санға ${step} қосылады.`],
  [[base+step*4,base+step*3,base+step*2,base+step,base],`Әр саннан ${step} азаяды.`],
  [[base,base*ratio,base*ratio**2,base*ratio**3,base*ratio**4],`Әр сан ${ratio}-ге көбейтіледі.`],
  [[base,base+2,base+6,base+12,base+20],'Айырымдар 2, 4, 6, 8 болып артады.'],
  [[base,base+step,base+step+1,base+step*2+1,base+step*2+2],`Кезекпен ${step} және 1 қосылады.`]
 ];
 return shuffle(shapes,random).map(([values,explanation])=>{
  const answer=values.at(-1);
  return {prompt:values.slice(0,-1).join(' · ')+' · ?',answer,explanation,picks:1,
   tiles:shuffle([answer,answer+2,answer-1,answer+5],random)};
 });
}

function words(random){
 const alphabet=[...'АБВДЕЖЗИЙКЛМНОПРСТУШЫІҚҢҮӨӘҒҰ'];
 return shuffle(WORDS,random).slice(0,PUZZLE_ROUNDS).map(([answer,prompt])=>{
  const decoys=shuffle(alphabet.filter(letter=>!answer.includes(letter)),random).slice(0,2);
  return {prompt,answer,picks:answer.length,tiles:shuffle([...answer,...decoys],random),explanation:answer};
 });
}

function sums(random){
 return Array.from({length:PUZZLE_ROUNDS},()=>{
  const values=shuffle(Array.from({length:12},(_,index)=>index+1),random).slice(0,7);
  const solution=values.slice(0,3),answer=solution.reduce((sum,value)=>sum+value,0);
  return {prompt:String(answer),answer,picks:3,tiles:shuffle(values,random),explanation:solution.join(' + ')+' = '+answer};
 });
}

const generators={pattern:patterns,word:words,sum:sums};
export const puzzleRounds=(kind,random=Math.random)=>generators[kind](random);
export function puzzleAnswer(kind,round,choice){
 const values=choice.map(index=>round.tiles[index]);
 if(kind==='word')return values.join('');
 if(kind==='sum')return values.reduce((total,value)=>total+value,0);
 return values[0];
}
