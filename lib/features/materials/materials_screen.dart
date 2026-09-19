import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app.dart';
import '../../core/providers.dart';
import '../../models/exam_models.dart';
import '../../models/learning_material.dart';
import '../../widgets/app_scaffold.dart';
import 'material_detail_screen.dart';

class MaterialsScreen extends ConsumerStatefulWidget {
  const MaterialsScreen({super.key});

  @override
  ConsumerState<MaterialsScreen> createState() => _MaterialsScreenState();
}

class _MaterialsScreenState extends ConsumerState<MaterialsScreen> {
  Subject? _subject;
  var _query = '';

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider).name;
    final materials = ref.watch(learningMaterialsProvider);
    return Scaffold(
      body: AppPage(
        child: CustomScrollView(
          slivers: [
            SliverToBoxAdapter(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const SizedBox(height: 8),
                  Text(
                    language == 'kk' ? 'Оқу материалдары' : 'Материалы',
                    style: Theme.of(context)
                        .textTheme
                        .headlineSmall
                        ?.copyWith(fontWeight: FontWeight.w900),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    language == 'kk'
                        ? 'Конспект → видео → тақырыптық тест'
                        : 'Конспект → видео → тематический тест',
                    style: TextStyle(
                      color: Theme.of(context).colorScheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: 18),
                  TextField(
                    onChanged: (value) => setState(() => _query = value),
                    decoration: InputDecoration(
                      hintText: language == 'kk'
                          ? 'Пән немесе тақырып іздеу'
                          : 'Поиск предмета или темы',
                      prefixIcon: const Icon(Icons.search_rounded),
                    ),
                  ),
                  const SizedBox(height: 14),
                  SizedBox(
                    height: 42,
                    child: ListView(
                      scrollDirection: Axis.horizontal,
                      children: [
                        _SubjectChip(
                          label: language == 'kk' ? 'Барлығы' : 'Все',
                          selected: _subject == null,
                          onSelected: () => setState(() => _subject = null),
                        ),
                        for (final subject in Subject.values)
                          _SubjectChip(
                            label: subject.label(language),
                            selected: _subject == subject,
                            onSelected: () =>
                                setState(() => _subject = subject),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),
                ],
              ),
            ),
            materials.when(
              loading: () => const SliverFillRemaining(
                child: Center(child: CircularProgressIndicator()),
              ),
              error: (error, _) => SliverFillRemaining(
                child:
                    Center(child: Text('Материалдарды жүктеу қатесі: $error')),
              ),
              data: (items) {
                final query = _query.trim().toLowerCase();
                final filtered = items.where((item) {
                  final subjectMatches =
                      _subject == null || item.subject == _subject;
                  final text =
                      '${item.title} ${item.topic} ${item.subject.label(language)}'
                          .toLowerCase();
                  return subjectMatches &&
                      (query.isEmpty || text.contains(query));
                }).toList();
                if (filtered.isEmpty) {
                  return const SliverFillRemaining(
                    child: Center(child: Text('Материал табылмады')),
                  );
                }
                return SliverList.separated(
                  itemCount: filtered.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 12),
                  itemBuilder: (context, index) =>
                      _MaterialCard(material: filtered[index]),
                );
              },
            ),
            const SliverToBoxAdapter(child: SizedBox(height: 32)),
          ],
        ),
      ),
    );
  }
}

class _SubjectChip extends StatelessWidget {
  const _SubjectChip({
    required this.label,
    required this.selected,
    required this.onSelected,
  });

  final String label;
  final bool selected;
  final VoidCallback onSelected;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(right: 8),
        child: ChoiceChip(
          label: Text(label),
          selected: selected,
          onSelected: (_) => onSelected(),
        ),
      );
}

class _MaterialCard extends StatelessWidget {
  const _MaterialCard({required this.material});

  final LearningMaterial material;

  @override
  Widget build(BuildContext context) => InkWell(
        borderRadius: BorderRadius.circular(22),
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute(
            builder: (_) => MaterialDetailScreen(material: material),
          ),
        ),
        child: SurfaceCard(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 52,
                height: 52,
                decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.primaryContainer,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Icon(
                  material.hasVideo
                      ? Icons.play_circle_fill_rounded
                      : Icons.description_rounded,
                  color: Theme.of(context).colorScheme.primary,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      spacing: 7,
                      runSpacing: 7,
                      children: [
                        Pill(label: material.subject.label('kk')),
                        if (material.hasVideo)
                          const Pill(
                            label: 'Видео',
                            icon: Icons.smart_display_rounded,
                          ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Text(
                      material.title,
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: 5),
                    Text(
                      material.summary,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: Theme.of(context).colorScheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 9),
                    Text(
                      material.durationMinutes == null
                          ? material.provider
                          : '${material.provider} · ${material.durationMinutes} мин',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: Theme.of(context).colorScheme.primary,
                      ),
                    ),
                  ],
                ),
              ),
              const Icon(Icons.chevron_right_rounded),
            ],
          ),
        ),
      );
}
