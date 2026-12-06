// Guest examples use separate inputs from the rewarded server rounds.
import {writeFileSync} from 'node:fs';
import {quizSlots,arenaLevels} from '../telegram-api/worker/quiz-tasks.js';
const slots = quizSlots.map((slot,round) =>
  slot.flatMap((task,i) => [2, 3, 4].map(k => [...task(k), arenaLevels[round][i]]))
);
writeFileSync(new URL('../miniapp/quiz-data/guest.json', import.meta.url), JSON.stringify(slots));
