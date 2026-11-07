import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app.dart';
import '../../core/localization/app_strings.dart';
import '../../core/providers.dart';
import '../../core/theme/app_theme.dart';
import '../../models/attempt_summary.dart';
import '../../models/exam_models.dart';
import '../../widgets/app_scaffold.dart';

class StatisticsScreen extends ConsumerWidget {
  const StatisticsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    final strings = AppStrings(language);
    final history = ref.watch(attemptHistoryProvider);
    return AppPage(
      child: history.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => _ErrorState(
          language: language,
          onRetry: () => ref.invalidate(attemptHistoryProvider),
        ),
        data: (attempts) => _StatisticsContent(
          attempts: attempts,
          language: language,
          strings: strings,
        ),
      ),
    );
  }
}

class _StatisticsContent extends StatelessWidget {
  const _StatisticsContent({
    required this.attempts,
    required this.language,
    required this.strings,
  });

  final List<AttemptSummary> attempts;
  final AppLanguage language;
  final AppStrings strings;

  @override
  Widget build(BuildContext context) {
    final full = attempts.where((item) => item.mode == ExamMode.full).toList();
    final average = full.isEmpty
        ? null
        : (full.map((item) => item.score).reduce((a, b) => a + b) / full.length)
            .round();
    final best = full.isEmpty
        ? null
        : full.map((item) => item.score).reduce((a, b) => a > b ? a : b);
    final totalSeconds = attempts.fold<int>(
      0,
      (sum, attempt) => sum + attempt.durationSeconds,
    );

    return ListView(children: [
      Text(strings.t('stats'),
          style: Theme.of(context)
              .textTheme
              .headlineMedium
              ?.copyWith(fontWeight: FontWeight.w700)),
      const SizedBox(height: 24),
      GridView.count(
        crossAxisCount: 2,
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        crossAxisSpacing: 10,
        mainAxisSpacing: 10,
        mainAxisExtent: 152 * MediaQuery.textScalerOf(context).scale(1),
        children: [
          _Metric(
              icon: Icons.stars_rounded,
              label:
                  language == AppLanguage.kk ? 'Орташа балл' : 'Средний балл',
              value: average?.toString() ?? '—',
              color: AppColors.accent),
          _Metric(
              icon: Icons.emoji_events_rounded,
              label: language == AppLanguage.kk ? 'Үздік балл' : 'Лучший балл',
              value: best?.toString() ?? '—',
              color: AppColors.warning),
          _Metric(
              icon: Icons.fact_check_rounded,
              label: language == AppLanguage.kk ? 'Тест саны' : 'Тестов',
              value: '${attempts.length}',
              color: AppColors.success),
          _Metric(
              icon: Icons.timer_rounded,
              label: language == AppLanguage.kk ? 'Оқу уақыты' : 'Время учёбы',
              value: _duration(totalSeconds, language),
              color: AppColors.accent),
        ],
      ),
      const SizedBox(height: 24),
      _ForecastCard(full: full, language: language, strings: strings),
      if (attempts.isEmpty) ...[
        const SizedBox(height: 24),
        SurfaceCard(
          child: Column(children: [
            const Icon(Icons.insights_rounded,
                size: 38, color: AppColors.accent),
            const SizedBox(height: 16),
            Text(
              language == AppLanguage.kk
                  ? 'Статистика әлі жиналмады'
                  : 'Статистики пока нет',
              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 8),
            Text(
              language == AppLanguage.kk
                  ? 'Бірінші тестті аяқтағаннан кейін нәтиже тарихы мен пәндік прогресс осы жерде көрінеді.'
                  : 'После первого завершённого теста здесь появятся история результатов и прогресс по предметам.',
              textAlign: TextAlign.center,
              style: TextStyle(
                  color: Theme.of(context).colorScheme.onSurfaceVariant),
            ),
          ]),
        ),
      ] else ...[
        const SizedBox(height: 24),
        _ScoreHistory(attempts: attempts.take(7).toList().reversed.toList()),
        const SizedBox(height: 24),
        _SubjectMastery(attempts: attempts, language: language),
      ],
    ]);
  }

  String _duration(int seconds, AppLanguage language) {
    final hours = seconds ~/ 3600;
    final minutes = seconds % 3600 ~/ 60;
    if (hours > 0) {
      return language == AppLanguage.kk
          ? '$hours сағ $minutes мин'
          : '$hours ч $minutes мин';
    }
    return '$minutes мин';
  }
}

class _ForecastCard extends StatelessWidget {
  const _ForecastCard({
    required this.full,
    required this.language,
    required this.strings,
  });

  final List<AttemptSummary> full;
  final AppLanguage language;
  final AppStrings strings;

  @override
  Widget build(BuildContext context) {
    String forecast;
    if (full.length < 3) {
      forecast = language == AppLanguage.kk
          ? 'Болжам үшін кемінде 3 толық тест тапсырыңыз'
          : 'Пройдите минимум 3 полных теста для прогноза';
    } else {
      final recent = full.take(5).toList();
      final mean = recent.map((item) => item.score).reduce((a, b) => a + b) /
          recent.length;
      final low = (mean - 5).round().clamp(0, 140);
      final high = (mean + 5).round().clamp(0, 140);
      forecast = language == AppLanguage.kk
          ? 'Болжамды диапазон: $low–$high балл'
          : 'Прогнозируемый диапазон: $low–$high баллов';
    }
    return SurfaceCard(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Icon(Icons.auto_graph_rounded,
              color: Theme.of(context).colorScheme.primary),
          const SizedBox(width: 10),
          Text(strings.t('estimate'),
              style:
                  const TextStyle(fontWeight: FontWeight.w700, fontSize: 17)),
        ]),
        const SizedBox(height: 16),
        Text(forecast,
            style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 17)),
        const SizedBox(height: 8),
        Text(strings.t('estimateNote'),
            style: TextStyle(
                fontSize: 12,
                color: Theme.of(context).colorScheme.onSurfaceVariant)),
      ]),
    );
  }
}

class _ScoreHistory extends StatelessWidget {
  const _ScoreHistory({required this.attempts});

  final List<AttemptSummary> attempts;

  @override
  Widget build(BuildContext context) => SurfaceCard(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('Соңғы нәтижелер',
              style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
          const SizedBox(height: 24),
          SizedBox(
            height: 130,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                for (final attempt in attempts)
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          Text('${attempt.score}',
                              style: const TextStyle(
                                  fontSize: 11, fontWeight: FontWeight.w600)),
                          const SizedBox(height: 5),
                          AnimatedContainer(
                            duration: const Duration(milliseconds: 450),
                            height: 18 + 82 * attempt.percentage,
                            decoration: BoxDecoration(
                              color: Theme.of(context).colorScheme.primary,
                              borderRadius: BorderRadius.circular(8),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ]),
      );
}

class _SubjectMastery extends StatelessWidget {
  const _SubjectMastery({required this.attempts, required this.language});

  final List<AttemptSummary> attempts;
  final AppLanguage language;

  @override
  Widget build(BuildContext context) {
    final scores = <Subject, int>{};
    final maximums = <Subject, int>{};
    for (final attempt in attempts) {
      for (final entry in attempt.subjectMaximums.entries) {
        maximums[entry.key] = (maximums[entry.key] ?? 0) + entry.value;
        scores[entry.key] =
            (scores[entry.key] ?? 0) + (attempt.bySubject[entry.key] ?? 0);
      }
    }
    return SurfaceCard(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(
            language == AppLanguage.kk
                ? 'Пәндік прогресс'
                : 'Прогресс по предметам',
            style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
        const SizedBox(height: 16),
        for (final subject in maximums.keys) ...[
          Row(children: [
            Expanded(
                child: Text(subject.label(language.name),
                    style: const TextStyle(fontWeight: FontWeight.w700))),
            Text(
                '${(100 * (scores[subject] ?? 0) / maximums[subject]!).round()}%',
                style: const TextStyle(fontWeight: FontWeight.w700)),
          ]),
          const SizedBox(height: 7),
          ClipRRect(
            borderRadius: BorderRadius.circular(99),
            child: LinearProgressIndicator(
              value: (scores[subject] ?? 0) / maximums[subject]!,
              minHeight: 7,
            ),
          ),
          const SizedBox(height: 15),
        ],
      ]),
    );
  }
}

class _Metric extends StatelessWidget {
  const _Metric(
      {required this.icon,
      required this.label,
      required this.value,
      required this.color});

  final IconData icon;
  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) => SurfaceCard(
        padding: const EdgeInsets.all(16),
        child: Row(children: [
          Container(
              padding: const EdgeInsets.all(9),
              decoration: BoxDecoration(
                  color: color.withValues(alpha: .12),
                  borderRadius: BorderRadius.circular(13)),
              child: Icon(icon, color: color, size: 20)),
          const SizedBox(width: 11),
          Expanded(
              child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                Text(value,
                    style: const TextStyle(
                        fontSize: 20, fontWeight: FontWeight.w700)),
                Text(label,
                    style: TextStyle(
                        fontSize: 11,
                        color: Theme.of(context).colorScheme.onSurfaceVariant)),
              ])),
        ]),
      );
}

class _ErrorState extends StatelessWidget {
  const _ErrorState({required this.language, required this.onRetry});

  final AppLanguage language;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Center(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const Icon(Icons.cloud_off_rounded, size: 42),
          const SizedBox(height: 16),
          Text(language == AppLanguage.kk
              ? 'Статистиканы жүктеу мүмкін болмады'
              : 'Не удалось загрузить статистику'),
          const SizedBox(height: 16),
          OutlinedButton(
            onPressed: onRetry,
            child: Text(language == AppLanguage.kk ? 'Қайталау' : 'Повторить'),
          ),
        ]),
      );
}
