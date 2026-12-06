import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { settleCompetitionAwards } from './competition-awards.js';

initializeApp();
const db = getFirestore();

export const submitExam = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in before cloud submission.');
  const {attemptId, answers} = request.data ?? {};
  if (typeof attemptId !== 'string' || typeof answers !== 'object') {
    throw new HttpsError('invalid-argument', 'Invalid attempt payload.');
  }
  const attemptRef = db.collection('examAttempts').doc(attemptId);
  const attemptSnapshot = await attemptRef.get();
  if (!attemptSnapshot.exists) throw new HttpsError('not-found', 'Attempt not found.');
  const attempt = attemptSnapshot.data();
  if (attempt.uid !== request.auth.uid || attempt.status !== 'in_progress') {
    throw new HttpsError('permission-denied', 'Attempt cannot be submitted.');
  }
  if (attempt.endsAt.toDate().getTime() + 60_000 < Date.now()) {
    throw new HttpsError('deadline-exceeded', 'Attempt expired.');
  }
  const questionIds = attempt.questionIds;
  if (!Array.isArray(questionIds) || questionIds.length !== 120) {
    throw new HttpsError('failed-precondition', 'Invalid exam blueprint.');
  }
  const snapshots = await Promise.all(questionIds.map((id) => db.collection('questions').doc(id).get()));
  let score = 0;
  const subjectScores = {};
  let correct = 0;
  for (const snapshot of snapshots) {
    if (!snapshot.exists) throw new HttpsError('failed-precondition', 'Question bank changed.');
    const question = snapshot.data();
    const expected = [...question.correctAnswers].sort();
    const actual = Array.isArray(answers[snapshot.id]) ? [...answers[snapshot.id]].sort() : [];
    const match = expected.length === actual.length && expected.every((value, index) => value === actual[index]);
    if (match) {
      score += question.points;
      correct++;
      subjectScores[question.subject] = (subjectScores[question.subject] ?? 0) + question.points;
    }
  }
  if (score > 140) throw new HttpsError('internal', 'Scoring invariant failed.');
  await db.runTransaction(async (transaction) => {
    const fresh = await transaction.get(attemptRef);
    if (fresh.data().status !== 'in_progress') throw new HttpsError('already-exists', 'Already submitted.');
    transaction.update(attemptRef, {
      status: 'completed',
      score,
      subjectScores,
      correct,
      completedAt: FieldValue.serverTimestamp(),
    });
  });
  return {score, maximumScore: 140, subjectScores, correct};
});

export const awardCompetitionWinners = onSchedule({
  schedule: '10 0 * * *',
  timeZone: 'Asia/Almaty',
  retryCount: 3,
}, () => settleCompetitionAwards(db, FieldValue.serverTimestamp));
