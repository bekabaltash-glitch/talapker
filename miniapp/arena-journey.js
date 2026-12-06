export const ARENA_QUIZZES=450;
export const ARENA_PASS=6;
export const ARENA_SUBJECTS=Object.freeze([
 'mathLiteracy','history','reading','mathematics','informatics','physics','chemistry','biology',
 'geography','worldHistory','law','foreignLanguage','kazakhLanguage','kazakhLiterature','russianLanguage','russianLiterature'
]);
export function arenaSubject(step){
 return Number.isInteger(step)&&step>=1&&step<=ARENA_QUIZZES?ARENA_SUBJECTS[(step-1)%ARENA_SUBJECTS.length]:null;
}
export function arenaJourneyStep(questions){
 const match=/^a([1-9]\d*)-q0$/.exec(questions?.[0]?.id||'');
 const step=Number(match?.[1]);
 return arenaSubject(step)?step:0;
}
