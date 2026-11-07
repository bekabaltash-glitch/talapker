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
                        ?.copyWith(fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    language == 'kk'
                        ? 'Конспект → видео → тақырыптық тест'
                        : 'Конспект → видео → тематический тест',
                    style: TextStyle(
                      color: Theme.of(context).colorScheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: 24),
                  TextField(
                    onChanged: (value) => setState(() => _query = value),
                    decoration: InputDecoration(
                      hintText: language == 'kk'
                          ? 'Пән немесе тақырып іздеу'
                          : 'Поиск предмета или темы',
                      prefixIcon: const Icon(Icons.search_rounded),
                    ),
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    height: 56,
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
                  const SizedBox(height: 16),
                ],
              ),
            ),
            materials.when(
              loading: () => SliverFillRemaining(
                child: AppLoadingState(label: language == 'kk' ? 'Материалдар жүктелуде…' : 'Загружаем материалы…'),
              ),
              error: (_, __) => SliverFillRemaining(
                child: AppStateView(
                  icon: Icons.wifi_off_rounded,
                  title: language == 'kk' ? 'Жүктеу мүмкін болмады' : 'Не удалось загрузить',
                  message: language == 'kk' ? 'Байланысты тексеріп, қайталап көріңіз.' : 'Проверьте соединение и попробуйте снова.',
                  actionLabel: language == 'kk' ? 'Қайталау' : 'Повторить',
                  onAction: () => ref.invalidate(learningMaterialsProvider),
                ),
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
                  return SliverFillRemaining(
                    child: AppStateView(
                      icon: Icons.search_off_rounded,
                      title: language == 'kk' ? 'Материал табылмады' : 'Ничего не найдено',
                      message: language == 'kk' ? 'Басқа тақырыпты іздеңіз немесе пән сүзгісін өзгертіңіз.' : 'Попробуйте другую тему или измените фильтр предмета.',
                    ),
                  );
                }
                return SliverList.separated(
                  itemCount: filtered.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 16),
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
        borderRadius: BorderRadius.circular(18),
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute(
            builder: (_) => MaterialDetailScreen(material: material),
          ),
        ),
        child: SurfaceCard(
          padding: const EdgeInsets.all(16),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: Theme.of(context)
                      .colorScheme
                      .primary
                      .withValues(alpha: .08),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(
                  material.hasVideo
                      ? Icons.play_circle_fill_rounded
                      : Icons.description_rounded,
                  color: Theme.of(context).colorScheme.primary,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${material.subject.label('kk')} · ${material.topic}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: Theme.of(context).colorScheme.onPrimaryContainer,
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 7),
                    Text(
                      material.title,
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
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
                    const SizedBox(height: 8),
                    Text(
                      material.durationMinutes == null
                          ? material.provider
                          : '${material.provider} · ${material.durationMinutes} мин',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: Theme.of(context).colorScheme.onSurfaceVariant,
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
