// Canonical keys are bundled on the server; client score/points/keys are never trusted.
export function gradeCoinExam(questionIds,answers,keys){
 if(!Array.isArray(questionIds)||questionIds.length!==120||new Set(questionIds).size!==120||!answers||typeof answers!=='object'||Array.isArray(answers)||Object.keys(answers).some(id=>!questionIds.includes(id)))throw new Error('INVALID_EXAM');
 let score=0,maximum=0;const counts={},types={};
 for(const id of questionIds){const q=keys[id];if(!q)throw new Error('INVALID_EXAM');const [subject,type,points,expected,options]=q;counts[subject]=(counts[subject]||0)+1;types[subject]||={};types[subject][type]=(types[subject][type]||0)+1;maximum+=points;
 const selected=answers[id]||[];if(!Array.isArray(selected)||selected.length>6||new Set(selected).size!==selected.length||selected.some(v=>typeof v!=='string'||v.length!==1||!options.includes(v)))throw new Error('INVALID_ANSWERS');
 if(selected.length&&selected.length===expected.length&&[...expected].every(v=>selected.includes(v)))score+=points;
 else if(points===2&&['multipleChoice','matching','contextMultiple'].includes(type)){const good=selected.filter(v=>expected.includes(v)).length,bad=selected.length-good;if(bad<=1&&good>=(expected.length===3?2:1))score++;}
 }
 const profiles=Object.keys(counts).filter(s=>!['history','reading','mathLiteracy'].includes(s));
 const combinations=['mathematics,informatics','mathematics,physics','mathematics,geography','biology,chemistry','biology,geography','foreignLanguage,worldHistory','geography,foreignLanguage','worldHistory,law','worldHistory,geography','kazakhLanguage,kazakhLiterature','russianLanguage,russianLiterature','chemistry,physics'];
 if(maximum!==140||counts.history!==20||counts.reading!==10||counts.mathLiteracy!==10||profiles.length!==2||!combinations.some(c=>c.split(',').every(s=>profiles.includes(s)))||profiles.some(s=>counts[s]!==40||types[s].singleChoice!==25||types[s].contextSingle!==5||types[s].multipleChoice!==5||types[s].matching!==5))throw new Error('INVALID_EXAM');
 return {score,maximum,coins:score>=133?30:score>=126?20:score>=112?10:0};
}
