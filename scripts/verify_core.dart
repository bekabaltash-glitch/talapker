import 'dart:io';

import 'package:talapker_app/models/exam_models.dart';
import 'package:talapker_app/services/exam_engine.dart';

void main() {
  final bank = <Question>[];
  for (final subject in Subject.values) {
    for (var i = 0; i < subject.examCount; i++) {
      final profile = subject == Subject.mathematics || subject == Subject.informatics;
      final type = !profile || i < 25
          ? QuestionType.singleChoice
          : i < 30
              ? QuestionType.contextSingle
              : i < 35
                  ? QuestionType.multipleChoice
                  : QuestionType.matching;
      bank.add(Question(
        id: '${subject.name}_$i',
        subject: subject,
        topic: 'verification',
        subtopic: 'blueprint',
        language: 'kk',
        type: type,
        difficulty: i % 10 < 5 ? Difficulty.easy : i % 10 < 8 ? Difficulty.medium : Difficulty.hard,
        text: 'Verification question $i',
        options: const [QuestionOption(id: 'A', text: 'A'), QuestionOption(id: 'B', text: 'B')],
        correctAnswers: const {'B'},
        explanation: 'Deterministic verification explanation.',
        curriculumObjective: 'Verify blueprint',
        points: type == QuestionType.multipleChoice || type == QuestionType.matching ? 2 : 1,
      ));
    }
  }
  const engine = ExamEngine();
  final session = engine.buildFullExam(bank, seed: 2026, now: DateTime.utc(2026));
  final answered = session.copyWith(answers: {for (final question in session.questions) question.id: {'B'}});
  final result = engine.score(answered);
  if (result.score != 140 || result.correct != 120 || session.questions.length != 120) {
    throw StateError('Core verification failed.');
  }
  stdout.writeln('Core verified: 120 questions, 140 points, 240 minutes.');
}
