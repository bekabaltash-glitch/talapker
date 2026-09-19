import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import '../models/exam_models.dart';

class LocalExamStore {
  const LocalExamStore(this._preferences);
  static const _activeExamKey = 'active_exam_v1';
  final SharedPreferences _preferences;

  Future<void> save(ExamSession session) =>
      _preferences.setString(_activeExamKey, jsonEncode(session.toJson()));

  ExamSession? restore() {
    final raw = _preferences.getString(_activeExamKey);
    if (raw == null) return null;
    try {
      return ExamSession.fromJson(
          Map<String, dynamic>.from(jsonDecode(raw) as Map));
    } catch (_) {
      return null;
    }
  }

  Future<void> clear() => _preferences.remove(_activeExamKey);
}
