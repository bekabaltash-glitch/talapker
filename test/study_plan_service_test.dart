import 'package:flutter_test/flutter_test.dart';
import 'package:talapker_app/models/attempt_summary.dart';
import 'package:talapker_app/models/exam_models.dart';
import 'package:talapker_app/services/study_plan_service.dart';

void main() {
  const service = StudyPlanService();

  test('builds a diagnostic plan when history is empty', () {
    final plan = service.build(
      attempts: const [],
      subjects: const [Subject.history, Subject.mathematics],
      targetScore: 120,
      examDate: DateTime(2026, 6, 1),
      now: DateTime(2026, 3, 1),
    );

    expect(plan.currentScore, isNull);
    expect(plan.weakestSubject, Subject.history);
    expect(plan.dailyQuestions, greaterThanOrEqualTo(12));
  });

  test('prioritizes the weakest subject and calculates target gap', () {
    final attempt = AttemptSummary(
      id: 'full-1',
      completedAt: DateTime(2026, 3, 1),
      score: 90,
      maxScore: 140,
      correct: 80,
      incorrect: 40,
      unanswered: 0,
      durationSeconds: 12000,
      bySubject: const {
        Subject.history: 16,
        Subject.mathematics: 20,
      },
      subjectMaximums: const {
        Subject.history: 20,
        Subject.mathematics: 50,
      },
      mode: ExamMode.full,
    );

    final plan = service.build(
      attempts: [attempt],
      subjects: const [Subject.history, Subject.mathematics],
      targetScore: 120,
      examDate: DateTime(2026, 4, 1),
      now: DateTime(2026, 3, 1),
    );

    expect(plan.currentScore, 90);
    expect(plan.scoreGap, 30);
    expect(plan.weakestSubject, Subject.mathematics);
    expect(plan.weakestAccuracy, .4);
    expect(plan.dailyQuestions, 24);
    expect(plan.weeklyFullMocks, 1);
  });
}
