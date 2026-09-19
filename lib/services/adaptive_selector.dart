import 'dart:math';

import '../models/exam_models.dart';

class TopicPerformance {
  const TopicPerformance({
    required this.topic,
    required this.accuracy,
    required this.timesAnswered,
    required this.averageResponseSeconds,
    this.lastSeen,
  });
  final String topic;
  final double accuracy;
  final int timesAnswered;
  final double averageResponseSeconds;
  final DateTime? lastSeen;
}

class AdaptiveSelector {
  const AdaptiveSelector();

  List<Question> select(
    List<Question> bank,
    Map<String, TopicPerformance> performance, {
    int count = 10,
    int? seed,
  }) {
    final random = Random(seed);
    final candidates = [...bank]..shuffle(random);
    candidates.sort((a, b) => _priority(b, performance[b.topic])
        .compareTo(_priority(a, performance[a.topic])));
    final seen = <String>{};
    return candidates
        .where((question) => seen.add(question.id))
        .take(count)
        .toList();
  }

  double _priority(Question question, TopicPerformance? stats) {
    if (stats == null || stats.timesAnswered < 3) return 1.2;
    final weakness = 1 - stats.accuracy.clamp(0, 1);
    final staleDays = stats.lastSeen == null
        ? 30
        : DateTime.now().difference(stats.lastSeen!).inDays;
    final spacing = min(staleDays / 14, 1.0);
    final masteryChallenge =
        stats.accuracy > .85 && question.difficulty == Difficulty.hard
            ? .45
            : 0;
    final tooEasy =
        stats.accuracy > .85 && question.difficulty == Difficulty.easy
            ? -.35
            : 0;
    return 1 + weakness * 2 + spacing * .4 + masteryChallenge + tooEasy;
  }
}
