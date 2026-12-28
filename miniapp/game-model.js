export function playerLevel(earned=0){earned=Number.isSafeInteger(earned)&&earned>0?earned:0;const level=Math.floor(Math.sqrt(earned/50))+1,from=50*(level-1)**2,to=50*level**2;return {level,earned,from,to,progress:Math.min(100,Math.round((earned-from)/(to-from)*100)),remaining:to-earned};}
export function prizeProgress(balance,prize){const cost=Number(prize?.cost);if(!Number.isSafeInteger(cost)||cost<1)return null;balance=Math.max(0,Number(balance)||0);return {percent:Math.min(100,Math.floor(balance/cost*100)),remaining:Math.max(0,cost-balance),ready:balance>=cost&&prize?.active===true&&prize?.stock>0};}
export function quizPosition(quiz,now=Date.now()){const size=quiz.questions?.length??10,limit=quiz.issuedAt+size*30000;let index=quiz.index,end=quiz.questionEndsAt;while(index<size&&now>=end){index++;end=Math.min(end+30000,limit);}return {index,questionEndsAt:end,finished:index>=size||now>=limit};}
export function validQuiz(quiz){
 const choice=id=>['A','B','C','D'].includes(id);
 const validOption=o=>o&&choice(o.id)&&typeof o.text==='string';
 const validQuestion=q=>q&&typeof q.id==='string'&&typeof q.text==='string'
  &&Array.isArray(q.options)&&q.options.length===4&&q.options.every(validOption)
  &&new Set(q.options.map(o=>o.id)).size===4;
 const size=quiz?.questions?.length;
 return Boolean(quiz&&Array.isArray(quiz.questions)&&(quiz.studyTopic&&quiz.guest?size>=1&&size<=10:size===10)
  &&quiz.questions.every(validQuestion)&&Array.isArray(quiz.answers)&&quiz.answers.length===size
  &&quiz.answers.every(a=>a===null||choice(a))&&Number.isInteger(quiz.index)&&quiz.index>=0&&quiz.index<=size
  &&Number.isFinite(quiz.issuedAt)&&Number.isFinite(quiz.questionEndsAt)
  &&(!quiz.guest||(Array.isArray(quiz.correct)&&quiz.correct.length===size&&quiz.correct.every(choice))));
}
