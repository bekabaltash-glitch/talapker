import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import '../models/attempt_summary.dart';

class AttemptHistoryStore {
  const AttemptHistoryStore(this._preferences);

  static const _key = 'attempt_history_v1';
  static const _limit = 50;
  final SharedPreferences _preferences;

  List<AttemptSummary> load() {
    final raw = _preferences.getString(_key);
    if (raw == null) return const [];
    try {
      final decoded = jsonDecode(raw) as List<dynamic>;
      final attempts = decoded
          .map((item) =>
              AttemptSummary.fromJson(Map<String, dynamic>.from(item as Map)))
          .toList();
      attempts.sort((a, b) => b.completedAt.compareTo(a.completedAt));
      return attempts;
    } catch (_) {
      return const [];
    }
  }

  Future<void> save(AttemptSummary attempt) async {
    final attempts = load()
        .where((existing) => existing.id != attempt.id)
        .toList()
      ..insert(0, attempt);
    await _preferences.setString(
      _key,
      jsonEncode(attempts.take(_limit).map((item) => item.toJson()).toList()),
    );
  }
}
