import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/providers.dart';
import '../../models/exam_models.dart';
import '../../models/attempt_summary.dart';
import '../../models/profile_combination.dart';
import '../../services/exam_engine.dart';

final examControllerProvider =
    NotifierProvider<ExamController, ExamSession?>(ExamController.new);

class ExamController extends Notifier<ExamSession?> {
  @override
  ExamSession? build() => null;

  Future<void> createFullExam() async {
    final preferences = await ref.read(preferencesProvider.future);
    final combination =
        profileCombinationById(preferences.getString('profile_combination'));
    final subjects = [
      ...ExamEngine.mandatorySubjects,
      ...combination.subjects,
    ];
    final questions =
        await ref.read(questionRepositoryProvider).loadApprovedQuestions(
              language: preferences.getString('language') ?? 'kk',
              subjects: subjects,
            );
    state = ref.read(examEngineProvider).buildFullExam(
          questions,
          profileSubjects: combination.subjects,
        );
    await _persist();
    ref.invalidate(activeExamProvider);
  }

  Future<void> createPractice({
    required ExamMode mode,
    Subject? subject,
    int count = 10,
  }) async {
    final preferences = await ref.read(preferencesProvider.future);
    final combination =
        profileCombinationById(preferences.getString('profile_combination'));
    final allowedSubjects = [
      ...const [Subject.history, Subject.reading, Subject.mathLiteracy],
      ...combination.subjects,
    ];
    final requestedSubjects = subject == null ? allowedSubjects : [subject];
    final questions =
        await ref.read(questionRepositoryProvider).loadApprovedQuestions(
              language: preferences.getString('language') ?? 'kk',
              subjects: requestedSubjects,
            );
    final daySeed = DateTime.now().year * 1000 +
        DateTime.now().month * 40 +
        DateTime.now().day;
    final random = Random(mode == ExamMode.daily ? daySeed : null);
    final selected = <Question>[];
    if (subject != null) {
      final pool = questions
          .where((question) => question.subject == subject)
          .toList()
        ..shuffle(random);
      selected.addAll(pool.take(count));
    } else {
      final perSubject = max(1, count ~/ allowedSubjects.length);
      for (final item in allowedSubjects) {
        final pool = questions
            .where((question) => question.subject == item)
            .toList()
          ..shuffle(random);
        selected.addAll(pool.take(perSubject));
      }
      if (selected.length < count) {
        final used = selected.map((question) => question.id).toSet();
        final rest = questions
            .where((question) =>
                allowedSubjects.contains(question.subject) &&
                !used.contains(question.id))
            .toList()
          ..shuffle(random);
        selected.addAll(rest.take(count - selected.length));
      }
    }
    if (selected.isEmpty) {
      throw StateError('Practice questions are unavailable.');
    }
    final startedAt = DateTime.now();
    state = ExamSession(
      id: '${mode.name}_${startedAt.millisecondsSinceEpoch}',
      questions: selected.take(count).toList(),
      startedAt: startedAt,
      endsAt: startedAt.add(Duration(minutes: max(15, count * 2))),
      mode: mode,
    );
    await _persist();
    ref.invalidate(activeExamProvider);
  }

  Future<bool> restore() async {
    final stored = (await ref.read(examStoreProvider.future)).restore();
    if (stored == null || stored.endsAt.isBefore(DateTime.now())) return false;
    state = stored;
    ref.invalidate(activeExamProvider);
    return true;
  }

  Future<void> answer(String option) async {
    final session = state;
    if (session == null) return;
    final question = session.questions[session.currentIndex];
    final answers = Map<String, Set<String>>.from(session.answers);
    final selected = Set<String>.from(answers[question.id] ?? const {});
    final multi = question.type == QuestionType.multipleChoice ||
        question.type == QuestionType.contextMultiple ||
        question.type == QuestionType.matching;
    if (multi) {
      selected.contains(option)
          ? selected.remove(option)
          : selected.add(option);
    } else {
      selected
        ..clear()
        ..add(option);
    }
    answers[question.id] = selected;
    state = session.copyWith(answers: answers);
    await _persist();
  }

  Future<void> goTo(int index) async {
    final session = state;
    if (session == null || index < 0 || index >= session.questions.length) {
      return;
    }
    state = session.copyWith(currentIndex: index);
    await _persist();
  }

  Future<void> toggleFlag() async {
    final session = state;
    if (session == null) return;
    final id = session.questions[session.currentIndex].id;
    final flagged = Set<String>.from(session.flagged);
    flagged.contains(id) ? flagged.remove(id) : flagged.add(id);
    state = session.copyWith(flagged: flagged);
    await _persist();
  }

  Future<void> finish() async {
    final session = state;
    if (session != null) {
      final result = ref.read(examEngineProvider).score(session);
      final store = await ref.read(attemptHistoryStoreProvider.future);
      await store.save(AttemptSummary.fromSession(session, result));
      ref.invalidate(attemptHistoryProvider);
    }
    await (await ref.read(examStoreProvider.future)).clear();
    ref.invalidate(activeExamProvider);
  }

  Future<void> _persist() async {
    final current = state;
    if (current != null) {
      await (await ref.read(examStoreProvider.future)).save(current);
    }
  }
}
