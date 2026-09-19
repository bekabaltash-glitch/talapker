import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app.dart';
import '../../core/localization/app_strings.dart';
import '../../core/providers.dart';
import '../../core/theme/app_theme.dart';
import '../../models/exam_models.dart';
import '../../models/profile_combination.dart';
import '../../services/exam_engine.dart';
import '../../services/study_plan_service.dart';
import '../../widgets/app_scaffold.dart';
import '../exam/exam_intro_screen.dart';
import '../exam/practice_setup_screen.dart';

class SmartPlanScreen extends ConsumerWidget {
  const SmartPlanScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    final strings = AppStrings(language);
    final preferences = ref.watch(preferencesProvider).value;
    final attempts = ref.watch(attemptHistoryProvider);
    final combination = profileCombinationById(
      preferences?.getString('profile_combination'),
    );
    final subjects = <Subject>[
      ...ExamEngine.mandatorySubjects,
      ...combination.subjects,
    ];
    final target = preferences?.getInt('target_score') ?? 120;
    final examDate = DateTime.tryParse(
          preferences?.getString('exam_date') ?? '',
        ) ??
        DateTime.now().add(const Duration(days: 83));

    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        title: Text(language == AppLanguage.kk
            ? 'Ақылды дайындық жоспары'
            : 'Умный план подготовки'),
      ),
      body: attempts.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => Center(
          child: Text(language == AppLanguage.kk
              ? 'Жоспарды жүктеу мүмкін болмады'
              : 'Не удалось загрузить план'),
        ),
        data: (history) {
          final plan = const StudyPlanService().build(
            attempts: history,
            subjects: subjects,
            targetScore: target,
            examDate: examDate,
          );
          return AppPage(
            child: ListView(children: [
              _PlanHero(plan: plan, language: language),
              const SizedBox(height: 18),
              _WhyCard(plan: plan, language: language),
              const SizedBox(height: 26),
              Text(
                language == AppLanguage.kk
                    ? 'Бүгінгі 3 қадам'
                    : '3 шага на сегодня',
                style: Theme.of(context)
                    .textTheme
                    .titleLarge
                    ?.copyWith(fontWeight: FontWeight.w900),
              ),
              const SizedBox(height: 12),
              _MissionCard(
                number: '01',
                icon: Icons.center_focus_strong_rounded,
                color: AppColors.accent,
                title: plan.currentScore == null
                    ? (language == AppLanguage.kk
                        ? 'Деңгейіңді анықта'
                        : 'Определи свой уровень')
                    : plan.weakestSubject.label(language.name),
                subtitle: plan.currentScore == null
                    ? (language == AppLanguage.kk
                        ? 'Алдымен 10 сұрақтық диагностика'
                        : 'Сначала диагностика из 10 вопросов')
                    : (language == AppLanguage.kk
                        ? '${plan.dailyQuestions} сұрақ · әлсіз пәнді күшейту'
                        : '${plan.dailyQuestions} вопросов · усиление слабого предмета'),
                button: language == AppLanguage.kk ? 'Бастау' : 'Начать',
                onTap: () => _openPractice(
                  context,
                  ExamMode.subject,
                  subject: plan.weakestSubject,
                ),
              ),
              const SizedBox(height: 10),
              _MissionCard(
                number: '02',
                icon: Icons.timer_rounded,
                color: AppColors.warning,
                title: language == AppLanguage.kk
                    ? 'Уақытқа спринт'
                    : 'Спринт на время',
                subtitle: language == AppLanguage.kk
                    ? '10 сұрақ · 20 минут · жылдам шешім'
                    : '10 вопросов · 20 минут · быстрые решения',
                button: language == AppLanguage.kk ? 'Спринт' : 'Спринт',
                onTap: () => _openPractice(context, ExamMode.quick),
              ),
              const SizedBox(height: 10),
              _MissionCard(
                number: '03',
                icon: Icons.monitor_heart_rounded,
                color: AppColors.success,
                title: language == AppLanguage.kk
                    ? 'Апталық бақылау'
                    : 'Недельный контроль',
                subtitle: language == AppLanguage.kk
                    ? 'Аптасына ${plan.weeklyFullMocks} рет толық 120 сұрақ'
                    : '${plan.weeklyFullMocks} полный тест из 120 вопросов в неделю',
                button: strings.t('mock'),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const ExamIntroScreen()),
                ),
              ),
              const SizedBox(height: 26),
              _WeekRoute(plan: plan, language: language),
              const SizedBox(height: 28),
            ]),
          );
        },
      ),
    );
  }
}

void _openPractice(
  BuildContext context,
  ExamMode mode, {
  Subject? subject,
}) {
  Navigator.of(context).push(
    MaterialPageRoute(
      builder: (_) => PracticeSetupScreen(
        mode: mode,
        initialSubject: subject,
      ),
    ),
  );
}

class _PlanHero extends StatelessWidget {
  const _PlanHero({required this.plan, required this.language});
  final StudyPlan plan;
  final AppLanguage language;

  @override
  Widget build(BuildContext context) => SurfaceCard(
        color: Theme.of(context).colorScheme.primary,
        padding: const EdgeInsets.all(22),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: .15),
                borderRadius: BorderRadius.circular(15),
              ),
              child: const Icon(Icons.route_rounded, color: Colors.white),
            ),
            const Spacer(),
            Text(
              language == AppLanguage.kk
                  ? '${plan.daysRemaining} күн қалды'
                  : 'Осталось ${plan.daysRemaining} дн.',
              style: const TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.w800,
              ),
            ),
          ]),
          const SizedBox(height: 24),
          Text(
            plan.currentScore == null
                ? (language == AppLanguage.kk
                    ? 'Алғашқы нәтижеңді анықтайық'
                    : 'Определим твой первый результат')
                : (language == AppLanguage.kk
                    ? '${plan.currentScore} → ${plan.targetScore} балл маршруты'
                    : 'Маршрут ${plan.currentScore} → ${plan.targetScore} баллов'),
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  color: Colors.white,
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: 9),
          Text(
            plan.currentScore == null
                ? (language == AppLanguage.kk
                    ? 'Диагностикадан кейін жоспар әр нәтижеңе қарай автоматты өзгереді.'
                    : 'После диагностики план будет автоматически меняться по твоим результатам.')
                : (language == AppLanguage.kk
                    ? 'Мақсатқа дейін ${plan.scoreGap} балл. Күн сайын ${plan.dailyQuestions} сұрақтан орында.'
                    : 'До цели ${plan.scoreGap} баллов. Решай по ${plan.dailyQuestions} вопросов в день.'),
            style: TextStyle(color: Colors.white.withValues(alpha: .82)),
          ),
          const SizedBox(height: 18),
          ClipRRect(
            borderRadius: BorderRadius.circular(99),
            child: LinearProgressIndicator(
              value: plan.targetProgress,
              minHeight: 9,
              color: Colors.white,
              backgroundColor: Colors.white.withValues(alpha: .2),
            ),
          ),
        ]),
      );
}

class _WhyCard extends StatelessWidget {
  const _WhyCard({required this.plan, required this.language});
  final StudyPlan plan;
  final AppLanguage language;

  @override
  Widget build(BuildContext context) => SurfaceCard(
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Icon(Icons.auto_awesome_rounded,
              color: Theme.of(context).colorScheme.primary),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  language == AppLanguage.kk
                      ? 'Неге дәл осы жоспар?'
                      : 'Почему именно этот план?',
                  style: const TextStyle(fontWeight: FontWeight.w900),
                ),
                const SizedBox(height: 6),
                Text(
                  plan.weakestAccuracy == null
                      ? (language == AppLanguage.kk
                          ? 'Әзірге дерек жоқ. Алғашқы тесттен кейін әлсіз пән, жүктеме және бақылау жиілігі есептеледі.'
                          : 'Пока данных нет. После первого теста рассчитаем слабый предмет, нагрузку и частоту контроля.')
                      : (language == AppLanguage.kk
                          ? 'Ең төмен көрсеткіш — ${plan.weakestSubject.label(language.name)} (${(plan.weakestAccuracy! * 100).round()}%). Жоспар алдымен осы пәнге көбірек уақыт бөледі.'
                          : 'Самый низкий результат — ${plan.weakestSubject.label(language.name)} (${(plan.weakestAccuracy! * 100).round()}%). План сначала усилит этот предмет.'),
                  style: TextStyle(
                    height: 1.45,
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
        ]),
      );
}

class _MissionCard extends StatelessWidget {
  const _MissionCard({
    required this.number,
    required this.icon,
    required this.color,
    required this.title,
    required this.subtitle,
    required this.button,
    required this.onTap,
  });

  final String number;
  final IconData icon;
  final Color color;
  final String title;
  final String subtitle;
  final String button;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => SurfaceCard(
        padding: const EdgeInsets.all(15),
        child: Row(children: [
          SizedBox(
            width: 34,
            child: Text(
              number,
              style: TextStyle(
                color: Theme.of(context).colorScheme.onSurfaceVariant,
                fontWeight: FontWeight.w900,
              ),
            ),
          ),
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: color.withValues(alpha: .12),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Icon(icon, color: color, size: 21),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title,
                    style: const TextStyle(fontWeight: FontWeight.w900)),
                const SizedBox(height: 3),
                Text(
                  subtitle,
                  style: TextStyle(
                    fontSize: 12,
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          TextButton(onPressed: onTap, child: Text(button)),
        ]),
      );
}

class _WeekRoute extends StatelessWidget {
  const _WeekRoute({required this.plan, required this.language});
  final StudyPlan plan;
  final AppLanguage language;

  @override
  Widget build(BuildContext context) {
    final days = language == AppLanguage.kk
        ? const ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жс']
        : const ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
    return SurfaceCard(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(
          language == AppLanguage.kk ? '7 күндік маршрут' : 'Маршрут на 7 дней',
          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900),
        ),
        const SizedBox(height: 6),
        Text(
          language == AppLanguage.kk
              ? 'Күнделікті қысқа жұмыс + тұрақты толық бақылау'
              : 'Короткая ежедневная работа + полный контроль',
          style: TextStyle(
            color: Theme.of(context).colorScheme.onSurfaceVariant,
          ),
        ),
        const SizedBox(height: 18),
        Row(
          children: [
            for (var index = 0; index < days.length; index++)
              Expanded(
                child: Column(children: [
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(
                      color: index == 6
                          ? Theme.of(context).colorScheme.primary
                          : Theme.of(context)
                              .colorScheme
                              .surfaceContainerHighest,
                      shape: BoxShape.circle,
                    ),
                    alignment: Alignment.center,
                    child: Icon(
                      index == 6
                          ? Icons.fact_check_rounded
                          : Icons.check_rounded,
                      size: 17,
                      color: index == 6
                          ? Colors.white
                          : Theme.of(context).colorScheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: 7),
                  Text(days[index],
                      style: const TextStyle(
                          fontSize: 11, fontWeight: FontWeight.w800)),
                ]),
              ),
          ],
        ),
        const SizedBox(height: 16),
        Text(
          language == AppLanguage.kk
              ? '6 күн — қысқа практика, 7-күн — толық ҰБТ және жоспарды қайта есептеу.'
              : '6 дней — короткая практика, 7-й день — полный ЕНТ и пересчёт плана.',
          style: const TextStyle(fontSize: 12, height: 1.4),
        ),
      ]),
    );
  }
}
