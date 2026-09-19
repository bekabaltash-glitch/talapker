import 'package:flutter_test/flutter_test.dart';
import 'package:talapker_app/models/exam_models.dart';
import 'package:talapker_app/repositories/learning_material_repository.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('learning library covers every supported subject', () async {
    final materials = await AssetLearningMaterialRepository().load();
    expect(materials.length, greaterThanOrEqualTo(Subject.values.length));
    expect(
      materials.map((material) => material.subject).toSet(),
      containsAll(Subject.values),
    );
    expect(materials.every((material) => material.notes.length >= 3), isTrue);
  });

  test('embedded YouTube ids and sources are valid', () async {
    final materials = await AssetLearningMaterialRepository().load();
    final videos = materials.where((material) => material.hasVideo).toList();
    expect(videos.length, greaterThanOrEqualTo(5));
    for (final material in videos) {
      expect(material.videoId, matches(RegExp(r'^[A-Za-z0-9_-]{11}$')));
      expect(Uri.parse(material.sourceUrl).isAbsolute, isTrue);
    }
  });

  test('informatics has a useful multi-topic video library', () async {
    final materials = await AssetLearningMaterialRepository().load();
    final informaticsVideos = materials
        .where(
          (material) =>
              material.subject == Subject.informatics && material.hasVideo,
        )
        .toList();

    expect(informaticsVideos.length, greaterThanOrEqualTo(10));
    expect(
      informaticsVideos.map((material) => material.topic).toSet().length,
      greaterThanOrEqualTo(6),
    );
  });
}
