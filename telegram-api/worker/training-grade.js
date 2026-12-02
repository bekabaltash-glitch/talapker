export function gradeTraining(ids,answers,keys,count){
 if(!Array.isArray(ids)||ids.length!==count||new Set(ids).size!==count||!answers||typeof answers!=='object'||Array.isArray(answers)||Object.keys(answers).some(id=>!ids.includes(id)))throw new Error('INVALID_EXAM');
 let score=0,maximum=0,answered=0;
 for(const id of ids){const key=keys[id],chosen=answers[id]||[];if(!key||!Array.isArray(chosen)||chosen.some(v=>typeof v!=='string'||v.length!==1||!key[4].includes(v))||new Set(chosen).size!==chosen.length)throw new Error('INVALID_EXAM');const correct=[...key[3]],valid=chosen.filter(x=>correct.includes(x)).length,wrong=chosen.length-valid;maximum+=key[2];if(chosen.length)answered++;if(!wrong&&valid===correct.length)score+=key[2];else if(key[2]===2&&wrong<=1&&valid>=(correct.length>=3?2:1))score++;
 }
 return {score,maximum,answered};
}
