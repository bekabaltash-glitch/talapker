import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:talapker_app/models/attempt_summary.dart';
import 'package:talapker_app/models/exam_models.dart';
import 'package:talapker_app/services/attempt_history_store.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('completed attempts persist and duplicate ids are replaced', () async {
    SharedPreferences.setMockInitialValues({});
    final preferences = await SharedPreferences.getInstance();
    final store = AttemptHistoryStore(preferences);
    final first = AttemptSummary(
      id: 'attempt-1',
      completedAt: DateTime(2026, 9, 19),
      score: 8,
      maxScore: 10,
      correct: 8,
      incorrect: 2,
      unanswered: 0,
      durationSeconds: 600,
      bySubject: const {Subject.history: 8},
      subjectMaximums: const {Subject.history: 10},
      mode: ExamMode.quick,
    );
    await store.save(first);
    await store.save(
      AttemptSummary(
        id: first.id,
        completedAt: DateTime(2026, 9, 20),
        score: 9,
        maxScore: 10,
        correct: 9,
        incorrect: 1,
        unanswered: 0,
        durationSeconds: 540,
        bySubject: const {Subject.history: 9},
        subjectMaximums: const {Subject.history: 10},
        mode: ExamMode.quick,
      ),
    );

    final restored = store.load();
    expect(restored, hasLength(1));
    expect(restored.single.score, 9);
    expect(restored.single.mode, ExamMode.quick);
  });
}
