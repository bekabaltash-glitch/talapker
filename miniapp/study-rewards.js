export const STUDY_REWARD_LIMITS = Object.freeze({free:8,plus:16,pro:23});
export const DAILY_QUIZ_MAXIMUM = 3;
export const REWARD_GOAL_COST = 4230;
export const REWARD_GOAL_PRIZE = 'samsung-galaxy-buds-fe';

export function assessmentPoints(mode,score,maximum){
 if(!Number.isInteger(score)||!Number.isInteger(maximum)||maximum<=0||score<0||score>maximum)return 0;
 const points=score*100>=90*maximum?6:score*100>=75*maximum?4:score*100>=60*maximum?2:0;
 return (mode==='full'?2:mode==='subject'?1:0)*points;
}

export function studyRewardDaysFor(tier,cost=REWARD_GOAL_COST){
 const daily=(STUDY_REWARD_LIMITS[tier]??STUDY_REWARD_LIMITS.free)+DAILY_QUIZ_MAXIMUM+5;
 let days=Math.max(0,Math.floor(cost/(daily+30/7)));
 while(days*daily+Math.floor(days/7)*30<cost)days++;
 return days;
}
