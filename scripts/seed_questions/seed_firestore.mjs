import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

initializeApp({credential: applicationDefault()});
const db = getFirestore();
const bankPath = path.resolve('assets/question_bank');
const files = (await readdir(bankPath)).filter((name) => name.endsWith('_kz.json'));
const writer = db.bulkWriter();
let count = 0;

for (const file of files) {
  const questions = JSON.parse(await readFile(path.join(bankPath, file), 'utf8'));
  for (const question of questions) {
    // Draft imports remain inactive until a reviewer promotes them in the admin UI.
    if (question.status !== 'needs_review' || question.isActive !== false) {
      throw new Error(`Unsafe seed status in ${question.id}`);
    }
    writer.set(db.collection('questions').doc(question.id), question, {merge: false});
    count++;
  }
}
await writer.close();
console.log(`Imported ${count} reviewable question drafts.`);

