import '../models/attempt_summary.dart';
import '../models/exam_models.dart';

class StudyPlan {
  const StudyPlan({
    required this.targetScore,
    required this.daysRemaining,
    required this.currentScore,
    required this.weakestSubject,
    required this.weakestAccuracy,
    required this.dailyQuestions,
    required this.weeklyFullMocks,
  });

  final int targetScore;
  final int daysRemaining;
  final int? currentScore;
  final Subject weakestSubject;
  final double? weakestAccuracy;
  final int dailyQuestions;
  final int weeklyFullMocks;

  int? get scoreGap =>
      currentScore == null ? null : (targetScore - currentScore!).clamp(0, 140);

  double get targetProgress => currentScore == null || targetScore == 0
      ? 0
      : (currentScore! / targetScore).clamp(0, 1);
}

class StudyPlanService {
  const StudyPlanService();

  StudyPlan build({
    required List<AttemptSummary> attempts,
    required List<Subject> subjects,
    required int targetScore,
    required DateTime examDate,
    DateTime? now,
  }) {
    final today = now ?? DateTime.now();
    final daysRemaining = examDate.difference(today).inDays.clamp(0, 999);
    final fullAttempts = attempts
        .where((attempt) => attempt.mode == ExamMode.full)
        .take(5)
        .toList();
    final currentScore = fullAttempts.isEmpty
        ? null
        : (fullAttempts.fold<int>(0, (sum, item) => sum + item.score) /
                fullAttempts.length)
            .round();

    final scores = <Subject, int>{};
    final maximums = <Subject, int>{};
    for (final attempt in attempts) {
      for (final subject in subjects) {
        final maximum = attempt.subjectMaximums[subject];
        if (maximum == null || maximum == 0) continue;
        scores[subject] =
            (scores[subject] ?? 0) + (attempt.bySubject[subject] ?? 0);
        maximums[subject] = (maximums[subject] ?? 0) + maximum;
      }
    }

    var weakestSubject = subjects.first;
    double? weakestAccuracy;
    for (final subject in subjects) {
      final maximum = maximums[subject];
      if (maximum == null || maximum == 0) continue;
      final accuracy = (scores[subject] ?? 0) / maximum;
      if (weakestAccuracy == null || accuracy < weakestAccuracy) {
        weakestSubject = subject;
        weakestAccuracy = accuracy;
      }
    }

    final gap =
        currentScore == null ? 30 : (targetScore - currentScore).clamp(0, 140);
    final urgency = daysRemaining <= 30
        ? 8
        : daysRemaining <= 90
            ? 4
            : 0;
    final dailyQuestions = (12 + (gap / 4).ceil() + urgency).clamp(12, 40);
    final weeklyFullMocks = daysRemaining <= 30
        ? 2
        : daysRemaining <= 90
            ? 1
            : 1;

    return StudyPlan(
      targetScore: targetScore,
      daysRemaining: daysRemaining,
      currentScore: currentScore,
      weakestSubject: weakestSubject,
      weakestAccuracy: weakestAccuracy,
      dailyQuestions: dailyQuestions,
      weeklyFullMocks: weeklyFullMocks,
    );
  }
}
