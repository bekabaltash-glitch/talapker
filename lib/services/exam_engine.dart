import 'dart:math';

import '../models/exam_models.dart';

class ExamBlueprintException implements Exception {
  const ExamBlueprintException(this.message);
  final String message;
  @override
  String toString() => message;
}

class ExamEngine {
  const ExamEngine();

  static const duration = Duration(minutes: 240);
  static const totalQuestions = 120;
  static const maximumScore = 140;

  static const mandatorySubjects = [
    Subject.history,
    Subject.reading,
    Subject.mathLiteracy
  ];
  static const defaultProfileSubjects = [
    Subject.mathematics,
    Subject.informatics
  ];

  ExamSession buildFullExam(
    List<Question> bank, {
    List<Subject> profileSubjects = defaultProfileSubjects,
    DateTime? now,
    int? seed,
  }) {
    if (profileSubjects.length != 2 ||
        profileSubjects.any((subject) => !subject.isProfile)) {
      throw const ExamBlueprintException(
          'Exactly two profile subjects are required.');
    }
    final random = Random(seed);
    final selected = <Question>[];
    for (final subject in [...mandatorySubjects, ...profileSubjects]) {
      final pool = bank.where((q) => q.subject == subject).toList()
        ..shuffle(random);
      if (pool.length < subject.examCount) {
        throw ExamBlueprintException(
          '${subject.name}: requires ${subject.examCount}, found ${pool.length}',
        );
      }
      if (subject.isProfile) {
        selected.addAll(_selectProfile(pool, subject));
      } else {
        selected.addAll(pool.take(subject.examCount));
      }
    }
    validateBlueprint(selected, profileSubjects: profileSubjects);
    final start = now ?? DateTime.now();
    return ExamSession(
      id: 'exam_${start.millisecondsSinceEpoch}',
      questions: selected,
      startedAt: start,
      endsAt: start.add(duration),
    );
  }

  List<Question> _selectProfile(List<Question> pool, Subject subject) {
    final requiredTypes = <QuestionType, int>{
      QuestionType.singleChoice: 25,
      QuestionType.contextSingle: 5,
      QuestionType.multipleChoice: 5,
      QuestionType.matching: 5,
    };
    final result = <Question>[];
    for (final entry in requiredTypes.entries) {
      final candidates =
          pool.where((q) => q.type == entry.key).take(entry.value).toList();
      if (candidates.length != entry.value) {
        throw ExamBlueprintException(
          '${subject.name}/${entry.key.name}: requires ${entry.value}, found ${candidates.length}',
        );
      }
      result.addAll(candidates);
    }
    return result;
  }

  void validateBlueprint(
    List<Question> questions, {
    List<Subject> profileSubjects = defaultProfileSubjects,
  }) {
    if (questions.length != totalQuestions) {
      throw ExamBlueprintException(
          'Expected 120 questions, found ${questions.length}');
    }
    for (final subject in [...mandatorySubjects, ...profileSubjects]) {
      final actual = questions.where((q) => q.subject == subject).length;
      if (actual != subject.examCount) {
        throw ExamBlueprintException(
            '${subject.name}: expected ${subject.examCount}, found $actual');
      }
    }
    final maxScore = questions.fold<int>(0, (sum, q) => sum + q.points);
    if (maxScore != maximumScore) {
      throw ExamBlueprintException(
          'Expected maximum score 140, found $maxScore');
    }
  }

  ExamResult score(ExamSession session) {
    var score = 0;
    var correct = 0;
    var incorrect = 0;
    var unanswered = 0;
    final bySubject = {for (final subject in Subject.values) subject: 0};
    for (final question in session.questions) {
      final answer = session.answers[question.id];
      if (answer == null || answer.isEmpty) {
        unanswered++;
      } else if (question.isCorrect(answer)) {
        correct++;
        score += question.points;
        bySubject[question.subject] =
            bySubject[question.subject]! + question.points;
      } else {
        incorrect++;
      }
    }
    return ExamResult(
      score: score,
      maxScore: session.questions
          .fold<int>(0, (sum, question) => sum + question.points),
      correct: correct,
      incorrect: incorrect,
      unanswered: unanswered,
      bySubject: bySubject,
    );
  }
}
