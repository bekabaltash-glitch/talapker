import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../models/exam_models.dart';
import '../../models/learning_material.dart';
import '../../widgets/app_scaffold.dart';
import '../../widgets/embedded_youtube_player.dart';
import '../exam/practice_setup_screen.dart';

class MaterialDetailScreen extends StatelessWidget {
  const MaterialDetailScreen({required this.material, super.key});

  final LearningMaterial material;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(material.subject.label('kk'))),
      body: AppPage(
        child: ListView(
          children: [
            Text(
              material.title,
              style: Theme.of(context)
                  .textTheme
                  .headlineSmall
                  ?.copyWith(fontWeight: FontWeight.w900),
            ),
            const SizedBox(height: 8),
            Text(
              material.summary,
              style: TextStyle(
                height: 1.5,
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 18),
            if (material.videoId != null) ...[
              ClipRRect(
                borderRadius: BorderRadius.circular(20),
                child: EmbeddedYoutubePlayer(videoId: material.videoId!),
              ),
              const SizedBox(height: 12),
            ],
            SurfaceCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.verified_outlined),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'Дереккөз: ${material.provider}',
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Материал авторға тиесілі. TALAPKER видеоны көшірмей, ресми ойнатқыш арқылы көрсетеді.',
                    style: TextStyle(
                      fontSize: 12,
                      color: Theme.of(context).colorScheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: 10),
                  TextButton.icon(
                    onPressed: () => launchUrl(
                      Uri.parse(material.sourceUrl),
                      mode: LaunchMode.externalApplication,
                    ),
                    icon: const Icon(Icons.open_in_new_rounded),
                    label: const Text('Түпнұсқа дереккөзді ашу'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            Text(
              'Есте сақтайтын негізгі тұстар',
              style: Theme.of(context)
                  .textTheme
                  .titleLarge
                  ?.copyWith(fontWeight: FontWeight.w900),
            ),
            const SizedBox(height: 10),
            for (var i = 0; i < material.notes.length; i++)
              Padding(
                padding: const EdgeInsets.only(bottom: 9),
                child: SurfaceCard(
                  padding: const EdgeInsets.all(14),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      CircleAvatar(
                        radius: 13,
                        child: Text('${i + 1}',
                            style: const TextStyle(fontSize: 11)),
                      ),
                      const SizedBox(width: 11),
                      Expanded(child: Text(material.notes[i])),
                    ],
                  ),
                ),
              ),
            const SizedBox(height: 10),
            FilledButton.icon(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => PracticeSetupScreen(
                    mode: ExamMode.subject,
                    initialSubject: material.subject,
                  ),
                ),
              ),
              icon: const Icon(Icons.quiz_rounded),
              label: const Text('Тақырыпты тестпен бекіту'),
            ),
            const SizedBox(height: 28),
          ],
        ),
      ),
    );
  }
}
