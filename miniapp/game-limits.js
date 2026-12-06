export const GAME_LIMITS=Object.freeze({
 free:Object.freeze({quizzes:1,rooms:1,capacity:5,duels:1}),
 plus:Object.freeze({quizzes:3,rooms:3,capacity:15,duels:5}),
 pro:Object.freeze({quizzes:5,rooms:8,capacity:30,duels:10})
});
export const gameLimits=tier=>GAME_LIMITS[tier]||GAME_LIMITS.free;
export const quizAttemptId=(day,slot)=>slot===1?String(day):day+'_'+slot;
export const quizBonusAttempt=day=>day+'_bonus';
