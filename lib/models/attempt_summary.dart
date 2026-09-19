import 'exam_models.dart';

class AttemptSummary {
  const AttemptSummary({
    required this.id,
    required this.completedAt,
    required this.score,
    required this.maxScore,
    required this.correct,
    required this.incorrect,
    required this.unanswered,
    required this.durationSeconds,
    required this.bySubject,
    required this.subjectMaximums,
    required this.mode,
  });

  final String id;
  final DateTime completedAt;
  final int score;
  final int maxScore;
  final int correct;
  final int incorrect;
  final int unanswered;
  final int durationSeconds;
  final Map<Subject, int> bySubject;
  final Map<Subject, int> subjectMaximums;
  final ExamMode mode;

  double get percentage => maxScore == 0 ? 0 : score / maxScore;

  factory AttemptSummary.fromSession(
    ExamSession session,
    ExamResult result, {
    DateTime? completedAt,
  }) {
    final maximums = <Subject, int>{};
    for (final question in session.questions) {
      maximums[question.subject] =
          (maximums[question.subject] ?? 0) + question.points;
    }
    final finished = completedAt ?? DateTime.now();
    return AttemptSummary(
      id: session.id,
      completedAt: finished,
      score: result.score,
      maxScore: result.maxScore,
      correct: result.correct,
      incorrect: result.incorrect,
      unanswered: result.unanswered,
      durationSeconds: finished
          .difference(session.startedAt)
          .inSeconds
          .clamp(0, session.endsAt.difference(session.startedAt).inSeconds),
      bySubject: {
        for (final entry in result.bySubject.entries)
          if (maximums.containsKey(entry.key)) entry.key: entry.value,
      },
      subjectMaximums: maximums,
      mode: session.mode,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'completedAt': completedAt.toIso8601String(),
        'score': score,
        'maxScore': maxScore,
        'correct': correct,
        'incorrect': incorrect,
        'unanswered': unanswered,
        'durationSeconds': durationSeconds,
        'bySubject': bySubject.map((key, value) => MapEntry(key.name, value)),
        'subjectMaximums':
            subjectMaximums.map((key, value) => MapEntry(key.name, value)),
        'mode': mode.name,
      };

  factory AttemptSummary.fromJson(Map<String, dynamic> json) => AttemptSummary(
        id: json['id'] as String,
        completedAt: DateTime.parse(json['completedAt'] as String),
        score: json['score'] as int,
        maxScore: json['maxScore'] as int,
        correct: json['correct'] as int,
        incorrect: json['incorrect'] as int,
        unanswered: json['unanswered'] as int,
        durationSeconds: json['durationSeconds'] as int,
        bySubject: (json['bySubject'] as Map<String, dynamic>).map(
          (key, value) => MapEntry(Subject.values.byName(key), value as int),
        ),
        subjectMaximums: (json['subjectMaximums'] as Map<String, dynamic>).map(
          (key, value) => MapEntry(Subject.values.byName(key), value as int),
        ),
        mode: ExamMode.values.byName((json['mode'] ?? 'full') as String),
      );
}
