import 'dart:convert';

import 'package:flutter/services.dart';

import '../models/learning_material.dart';

abstract interface class LearningMaterialRepository {
  Future<List<LearningMaterial>> load({String language = 'kk'});
}

class AssetLearningMaterialRepository implements LearningMaterialRepository {
  AssetLearningMaterialRepository({AssetBundle? bundle})
      : _bundle = bundle ?? rootBundle;

  final AssetBundle _bundle;
  List<LearningMaterial>? _cache;

  @override
  Future<List<LearningMaterial>> load({String language = 'kk'}) async {
    final cached = _cache;
    if (cached != null) return cached;
    final source =
        await _bundle.loadString('assets/learning_materials/materials_kk.json');
    final decoded = jsonDecode(source) as List<dynamic>;
    return _cache = List<LearningMaterial>.unmodifiable(
      decoded.map(
        (item) =>
            LearningMaterial.fromJson(Map<String, dynamic>.from(item as Map)),
      ),
    );
  }
}
