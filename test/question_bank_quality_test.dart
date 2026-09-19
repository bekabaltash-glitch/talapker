import 'package:flutter_test/flutter_test.dart';
import 'package:talapker_app/models/exam_models.dart';
import 'package:talapker_app/models/profile_combination.dart';
import 'package:talapker_app/repositories/question_repository.dart';
import 'package:talapker_app/services/exam_engine.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  late List<Question> bank;

  setUpAll(() async {
    bank = await AssetQuestionRepository().loadApprovedQuestions();
  });

  test('bundled bank covers every supported subject', () {
    expect(bank, hasLength(3640));
    for (final subject in Subject.values) {
      final items = bank.where((question) => question.subject == subject);
      expect(
        items.length,
        greaterThanOrEqualTo(subject.examCount),
        reason: subject.name,
      );
    }
  });

  test('all items have valid answer sets and unique options', () {
    expect(bank.map((question) => question.id).toSet(), hasLength(bank.length));
    for (final question in bank) {
      final optionIds = question.options.map((option) => option.id).toSet();
      expect(optionIds, hasLength(5), reason: question.id);
      expect(
        question.options.map((option) => option.text).toSet(),
        hasLength(5),
        reason: question.id,
      );
      expect(optionIds.containsAll(question.correctAnswers), isTrue,
          reason: question.id);
      final multi = question.type == QuestionType.multipleChoice ||
          question.type == QuestionType.matching;
      expect(question.correctAnswers, hasLength(multi ? 2 : 1),
          reason: question.id);
      expect(question.points, multi ? 2 : 1, reason: question.id);
    }
  });

  test('every configured profile combination builds a 120-question exam', () {
    const engine = ExamEngine();
    for (final combination in profileCombinations) {
      final exam = engine.buildFullExam(
        bank,
        profileSubjects: combination.subjects,
        seed: combination.id.hashCode,
        now: DateTime(2026, 9, 20),
      );
      expect(exam.questions, hasLength(120), reason: combination.id);
      expect(
        exam.questions.fold<int>(0, (sum, question) => sum + question.points),
        140,
        reason: combination.id,
      );
    }
  });
}
