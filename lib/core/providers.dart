import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/exam_models.dart';
import '../repositories/learning_material_repository.dart';
import '../repositories/question_repository.dart';
import '../services/exam_engine.dart';
import '../services/attempt_history_store.dart';
import '../services/local_exam_store.dart';

final firebaseReadyProvider = Provider<bool>((ref) => false);

final preferencesProvider = FutureProvider<SharedPreferences>(
  (ref) => SharedPreferences.getInstance(),
);

final questionRepositoryProvider = Provider<QuestionRepository>((ref) {
  if (ref.watch(firebaseReadyProvider)) {
    return FirebaseQuestionRepository();
  }
  return AssetQuestionRepository();
});

final learningMaterialRepositoryProvider =
    Provider<LearningMaterialRepository>((ref) {
  return AssetLearningMaterialRepository();
});

final learningMaterialsProvider = FutureProvider((ref) async {
  return ref.watch(learningMaterialRepositoryProvider).load();
});

final examEngineProvider = Provider<ExamEngine>((ref) => const ExamEngine());

final examStoreProvider = FutureProvider<LocalExamStore>((ref) async {
  return LocalExamStore(await ref.watch(preferencesProvider.future));
});

final attemptHistoryStoreProvider =
    FutureProvider<AttemptHistoryStore>((ref) async {
  return AttemptHistoryStore(await ref.watch(preferencesProvider.future));
});

final attemptHistoryProvider = FutureProvider((ref) async {
  return (await ref.watch(attemptHistoryStoreProvider.future)).load();
});

final activeExamProvider = FutureProvider<ExamSession?>((ref) async {
  final session = (await ref.watch(examStoreProvider.future)).restore();
  if (session == null || session.endsAt.isBefore(DateTime.now())) return null;
  return session;
});

final questionsProvider = FutureProvider<List<Question>>((ref) async {
  return ref.watch(questionRepositoryProvider).loadApprovedQuestions();
});
