import 'package:flutter_test/flutter_test.dart';
import 'package:talapker_app/models/exam_models.dart';
import 'package:talapker_app/repositories/question_repository.dart';
import 'package:talapker_app/services/exam_engine.dart';

void main() {
  group('2026 UNT exam blueprint', () {
    late List<Question> bank;

    setUp(() async {
      bank = await DemoQuestionRepository().loadApprovedQuestions();
    });

    test('creates exactly 120 questions worth 140 points', () {
      const engine = ExamEngine();
      final exam =
          engine.buildFullExam(bank, seed: 42, now: DateTime(2026, 1, 1));
      expect(exam.questions, hasLength(120));
      expect(exam.questions.fold<int>(0, (sum, q) => sum + q.points), 140);
      expect(
          exam.endsAt.difference(exam.startedAt), const Duration(minutes: 240));
    });

    test('uses official subject counts', () {
      final exam = const ExamEngine().buildFullExam(bank, seed: 5);
      for (final subject in [
        ...ExamEngine.mandatorySubjects,
        ...ExamEngine.defaultProfileSubjects
      ]) {
        expect(exam.questions.where((q) => q.subject == subject),
            hasLength(subject.examCount));
      }
    });

    test('keeps all five subjects in consecutive exam sections', () {
      final exam = const ExamEngine().buildFullExam(bank, seed: 5);
      final sectionOrder = <Subject>[];
      for (final question in exam.questions) {
        if (sectionOrder.isEmpty || sectionOrder.last != question.subject) {
          sectionOrder.add(question.subject);
        }
      }
      expect(
        sectionOrder,
        [
          Subject.history,
          Subject.reading,
          Subject.mathLiteracy,
          Subject.mathematics,
          Subject.informatics,
        ],
      );
    });

    test('contains 20 distinct Kazakhstan history questions', () {
      final history = bank
          .where((question) => question.subject == Subject.history)
          .toList();
      expect(history, hasLength(20));
      expect(history.map((question) => question.text).toSet(), hasLength(20));
    });

    test('contains 10 distinct reading literacy contexts', () {
      final reading = bank
          .where((question) => question.subject == Subject.reading)
          .toList();
      expect(reading, hasLength(10));
      expect(reading.map((question) => question.text).toSet(), hasLength(10));
      expect(reading.every((question) => question.context?.isNotEmpty == true),
          isTrue);
    });

    test('uses official profile item-type distribution', () {
      final exam = const ExamEngine().buildFullExam(bank, seed: 8);
      for (final subject in [Subject.mathematics, Subject.informatics]) {
        final items = exam.questions.where((q) => q.subject == subject);
        expect(items.where((q) => q.type == QuestionType.singleChoice),
            hasLength(25));
        expect(items.where((q) => q.type == QuestionType.contextSingle),
            hasLength(5));
        expect(items.where((q) => q.type == QuestionType.multipleChoice),
            hasLength(5));
        expect(
            items.where((q) => q.type == QuestionType.matching), hasLength(5));
      }
    });
  });

  test('question scoring requires an exact answer set', () {
    const question = Question(
      id: 'q1',
      subject: Subject.informatics,
      topic: 'logic',
      subtopic: 'boolean',
      language: 'kk',
      type: QuestionType.multipleChoice,
      difficulty: Difficulty.medium,
      text: 'Тұжырымдарды таңдаңыз.',
      options: [
        QuestionOption(id: 'A', text: 'A'),
        QuestionOption(id: 'B', text: 'B')
      ],
      correctAnswers: {'A', 'B'},
      explanation: 'Екі тұжырым да шартты қанағаттандырады.',
      curriculumObjective: 'Логиканы қолдану',
      points: 2,
    );
    expect(question.isCorrect({'A'}), isFalse);
    expect(question.isCorrect({'A', 'B'}), isTrue);
    expect(question.isCorrect({'A', 'B', 'C'}), isFalse);
  });

  test('practice scoring uses the selected questions maximum', () {
    const question = Question(
      id: 'practice-1',
      subject: Subject.history,
      topic: 'independence',
      subtopic: 'date',
      language: 'kk',
      type: QuestionType.singleChoice,
      difficulty: Difficulty.easy,
      text: 'Сұрақ',
      options: [QuestionOption(id: 'A', text: 'A')],
      correctAnswers: {'A'},
      explanation: 'Түсіндірме',
      curriculumObjective: 'Мақсат',
    );
    final session = ExamSession(
      id: 'practice',
      questions: const [question],
      startedAt: DateTime(2026),
      endsAt: DateTime(2026, 1, 1, 0, 20),
      answers: const {
        'practice-1': {'A'}
      },
      mode: ExamMode.quick,
    );
    final result = const ExamEngine().score(session);
    expect(result.score, 1);
    expect(result.maxScore, 1);
  });

  test('active exam survives JSON round-trip', () {
    final bank = [
      const Question(
        id: 'q1',
        subject: Subject.history,
        topic: 'ancient',
        subtopic: 'stone_age',
        language: 'kk',
        type: QuestionType.singleChoice,
        difficulty: Difficulty.easy,
        text: 'Сұрақ',
        options: [QuestionOption(id: 'A', text: 'A')],
        correctAnswers: {'A'},
        explanation: 'Толық түсіндірме.',
        curriculumObjective: 'Мақсат',
      ),
    ];
    final original = ExamSession(
      id: 'test',
      questions: bank,
      startedAt: DateTime(2026, 1, 1),
      endsAt: DateTime(2026, 1, 1, 4),
      answers: const {
        'q1': {'A'}
      },
      flagged: const {'q1'},
    );
    final restored = ExamSession.fromJson(original.toJson());
    expect(restored.answers['q1'], {'A'});
    expect(restored.flagged, {'q1'});
    expect(restored.endsAt, original.endsAt);
  });
}
