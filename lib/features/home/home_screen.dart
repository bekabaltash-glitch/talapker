import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app.dart';
import '../../core/localization/app_strings.dart';
import '../../core/providers.dart';
import '../../core/theme/app_theme.dart';
import '../../models/exam_models.dart';
import '../../models/attempt_summary.dart';
import '../../models/profile_combination.dart';
import '../../services/exam_engine.dart';
import '../../widgets/app_scaffold.dart';
import '../auth/auth_screen.dart';
import '../exam/exam_intro_screen.dart';
import '../exam/exam_controller.dart';
import '../exam/exam_screen.dart';
import '../exam/practice_setup_screen.dart';
import '../materials/materials_screen.dart';
import '../plan/smart_plan_screen.dart';
import '../statistics/statistics_screen.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});
  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  var _tab = 0;

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final strings = AppStrings(language);
    final pages = [
      _Dashboard(strings: strings, language: language),
      const MaterialsScreen(),
      _Practice(strings: strings),
      const StatisticsScreen(),
      _Profile(strings: strings, language: language),
    ];
    return Scaffold(
      body: IndexedStack(index: _tab, children: pages),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (value) => setState(() => _tab = value),
        destinations: [
          NavigationDestination(
              icon: const Icon(Icons.home_outlined),
              selectedIcon: const Icon(Icons.home_rounded),
              label: strings.t('home')),
          NavigationDestination(
              icon: const Icon(Icons.auto_stories_outlined),
              selectedIcon: const Icon(Icons.auto_stories_rounded),
              label: language == AppLanguage.kk ? 'Оқу' : 'Учиться'),
          NavigationDestination(
              icon: const Icon(Icons.bolt_outlined),
              selectedIcon: const Icon(Icons.bolt_rounded),
              label: strings.t('practice')),
          NavigationDestination(
              icon: const Icon(Icons.bar_chart_outlined),
              selectedIcon: const Icon(Icons.bar_chart_rounded),
              label: strings.t('stats')),
          NavigationDestination(
              icon: const Icon(Icons.person_outline_rounded),
              selectedIcon: const Icon(Icons.person_rounded),
              label: strings.t('profile')),
        ],
      ),
    );
  }
}

class _Dashboard extends ConsumerWidget {
  const _Dashboard({required this.strings, required this.language});
  final AppStrings strings;
  final AppLanguage language;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final prefs = ref.watch(preferencesProvider).value;
    final target = prefs?.getInt('target_score') ?? 120;
    final dateRaw = prefs?.getString('exam_date');
    final examDate = DateTime.tryParse(dateRaw ?? '') ??
        DateTime.now().add(const Duration(days: 83));
    final days = examDate.difference(DateTime.now()).inDays.clamp(0, 999);
    final combination =
        profileCombinationById(prefs?.getString('profile_combination'));
    final progressSubjects = [
      ...ExamEngine.mandatorySubjects,
      ...combination.subjects
    ];
    final activeExam = ref.watch(activeExamProvider).value;
    final attempts = ref.watch(attemptHistoryProvider).value ?? const [];
    final fullAttempts =
        attempts.where((attempt) => attempt.mode == ExamMode.full).toList();
    final average = fullAttempts.isEmpty
        ? null
        : (fullAttempts
                    .map((attempt) => attempt.score)
                    .reduce((a, b) => a + b) /
                fullAttempts.length)
            .round();
    final streak =
        _calculateStreak(attempts.map((attempt) => attempt.completedAt));
    return CustomScrollView(
      slivers: [
        SliverToBoxAdapter(
          child: AppPage(
            child:
                Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Expanded(
                    child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                      Text(strings.t('hello'),
                          style: Theme.of(context)
                              .textTheme
                              .titleLarge
                              ?.copyWith(fontWeight: FontWeight.w900)),
                      const SizedBox(height: 4),
                      Text('🔥 $streak күндік серия',
                          style: TextStyle(
                              color: Theme.of(context)
                                  .colorScheme
                                  .onSurfaceVariant,
                              fontWeight: FontWeight.w600)),
                    ])),
                CircleAvatar(
                  radius: 24,
                  backgroundColor:
                      Theme.of(context).colorScheme.primaryContainer,
                  child: Text('Т',
                      style: TextStyle(
                          color: Theme.of(context).colorScheme.primary,
                          fontWeight: FontWeight.w900)),
                ),
              ]),
              const SizedBox(height: 22),
              _HeroCard(
                  days: days,
                  target: target,
                  average: average,
                  strings: strings),
              const SizedBox(height: 20),
              FilledButton(
                onPressed: () async {
                  if (activeExam != null) {
                    final restored = await ref
                        .read(examControllerProvider.notifier)
                        .restore();
                    if (restored && context.mounted) {
                      Navigator.of(context).push(
                        MaterialPageRoute(builder: (_) => const ExamScreen()),
                      );
                    }
                  } else if (context.mounted) {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                          builder: (_) => const ExamIntroScreen()),
                    );
                  }
                },
                child:
                    Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                  const Icon(Icons.play_arrow_rounded),
                  const SizedBox(width: 8),
                  Text(activeExam == null
                      ? strings.t('mock')
                      : (language == AppLanguage.kk
                          ? 'Тестті жалғастыру'
                          : 'Продолжить тест')),
                ]),
              ),
              const SizedBox(height: 26),
              InkWell(
                borderRadius: BorderRadius.circular(24),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const SmartPlanScreen()),
                ),
                child: SurfaceCard(
                  padding: const EdgeInsets.all(18),
                  color: Theme.of(context).colorScheme.primaryContainer,
                  child: Row(children: [
                    Container(
                      padding: const EdgeInsets.all(11),
                      decoration: BoxDecoration(
                        color: Theme.of(context).colorScheme.primary,
                        borderRadius: BorderRadius.circular(15),
                      ),
                      child:
                          const Icon(Icons.route_rounded, color: Colors.white),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            language == AppLanguage.kk
                                ? 'Ақылды дайындық жоспары'
                                : 'Умный план подготовки',
                            style: const TextStyle(
                                fontSize: 16, fontWeight: FontWeight.w900),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            language == AppLanguage.kk
                                ? 'Мақсатың мен әлсіз пәндеріңе сай күндік маршрут'
                                : 'Ежедневный маршрут по цели и слабым предметам',
                            style: TextStyle(
                              fontSize: 12,
                              color: Theme.of(context)
                                  .colorScheme
                                  .onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Icon(Icons.arrow_forward_ios_rounded, size: 17),
                  ]),
                ),
              ),
              const SizedBox(height: 26),
              Text(strings.t('practice'),
                  style: Theme.of(context)
                      .textTheme
                      .titleLarge
                      ?.copyWith(fontWeight: FontWeight.w900)),
              const SizedBox(height: 13),
              GridView.count(
                crossAxisCount: MediaQuery.sizeOf(context).width > 560 ? 4 : 2,
                childAspectRatio: 1.2,
                crossAxisSpacing: 12,
                mainAxisSpacing: 12,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                children: [
                  _Action(
                      icon: Icons.flash_on_rounded,
                      title: strings.t('quick'),
                      color: AppColors.warning,
                      onTap: () => _openPractice(context, ExamMode.quick)),
                  _Action(
                      icon: Icons.layers_rounded,
                      title: language == AppLanguage.kk
                          ? 'Пән бойынша'
                          : 'По предмету',
                      color: AppColors.accent,
                      onTap: () => _openPractice(context, ExamMode.subject)),
                  _Action(
                      icon: Icons.refresh_rounded,
                      title: strings.t('mistakes'),
                      color: AppColors.danger,
                      onTap: () => _showUnavailable(context, language)),
                  _Action(
                      icon: Icons.calendar_today_rounded,
                      title: strings.t('daily'),
                      color: AppColors.success,
                      onTap: () => _openPractice(context, ExamMode.daily)),
                ],
              ),
              const SizedBox(height: 28),
              Text(strings.t('progress'),
                  style: Theme.of(context)
                      .textTheme
                      .titleLarge
                      ?.copyWith(fontWeight: FontWeight.w900)),
              const SizedBox(height: 13),
              ...progressSubjects.map((subject) => Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: SurfaceCard(
                      padding: const EdgeInsets.all(15),
                      child: Row(children: [
                        _SubjectIcon(subject: subject),
                        const SizedBox(width: 13),
                        Expanded(
                            child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                              Text(subject.label(language.name),
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w800)),
                              const SizedBox(height: 5),
                              Text(
                                _subjectProgressText(
                                    subject, attempts, language),
                                style: TextStyle(
                                    color: Theme.of(context)
                                        .colorScheme
                                        .onSurfaceVariant,
                                    fontSize: 12),
                              ),
                            ])),
                        Text(_subjectProgressValue(subject, attempts),
                            style: Theme.of(context)
                                .textTheme
                                .titleLarge
                                ?.copyWith(fontWeight: FontWeight.w900)),
                      ]),
                    ),
                  )),
            ]),
          ),
        ),
      ],
    );
  }
}

void _openPractice(BuildContext context, ExamMode mode) {
  Navigator.of(context).push(
    MaterialPageRoute(builder: (_) => PracticeSetupScreen(mode: mode)),
  );
}

void _showUnavailable(BuildContext context, AppLanguage language) {
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      content: Text(language == AppLanguage.kk
          ? 'Қате сұрақтар бөлімі алғашқы аяқталған тесттен кейін ашылады.'
          : 'Работа над ошибками откроется после первого завершённого теста.'),
      behavior: SnackBarBehavior.floating,
    ),
  );
}

int _calculateStreak(Iterable<DateTime> dates) {
  final days =
      dates.map((date) => DateTime(date.year, date.month, date.day)).toSet();
  if (days.isEmpty) return 0;
  var cursor = DateTime.now();
  cursor = DateTime(cursor.year, cursor.month, cursor.day);
  if (!days.contains(cursor)) cursor = cursor.subtract(const Duration(days: 1));
  var streak = 0;
  while (days.contains(cursor)) {
    streak++;
    cursor = cursor.subtract(const Duration(days: 1));
  }
  return streak;
}

String _subjectProgressValue(
  Subject subject,
  List<AttemptSummary> attempts,
) {
  final relevant = attempts.where(
    (attempt) => attempt.subjectMaximums.containsKey(subject),
  );
  var score = 0;
  var maximum = 0;
  for (final attempt in relevant) {
    score += attempt.bySubject[subject] ?? 0;
    maximum += attempt.subjectMaximums[subject] ?? 0;
  }
  if (maximum == 0) return '—';
  return '${(score / maximum * 100).round()}%';
}

String _subjectProgressText(
  Subject subject,
  List<AttemptSummary> attempts,
  AppLanguage language,
) {
  final relevant = attempts
      .where((attempt) => attempt.subjectMaximums.containsKey(subject))
      .toList();
  if (relevant.isEmpty) {
    return language == AppLanguage.kk
        ? 'Алғашқы тесттен кейін есептеледі'
        : 'Рассчитаем после первого теста';
  }
  final latest = relevant.first;
  return language == AppLanguage.kk
      ? 'Соңғы нәтиже: ${latest.bySubject[subject] ?? 0}/${latest.subjectMaximums[subject]}'
      : 'Последний результат: ${latest.bySubject[subject] ?? 0}/${latest.subjectMaximums[subject]}';
}

class _HeroCard extends StatelessWidget {
  const _HeroCard(
      {required this.days,
      required this.target,
      required this.average,
      required this.strings});
  final int days;
  final int target;
  final int? average;
  final AppStrings strings;
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(22),
        decoration: BoxDecoration(
          color: Theme.of(context).colorScheme.primary,
          borderRadius: BorderRadius.circular(26),
          boxShadow: [
            BoxShadow(
                color: Theme.of(context)
                    .colorScheme
                    .primary
                    .withValues(alpha: .26),
                blurRadius: 30,
                offset: const Offset(0, 14))
          ],
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(strings.t('days'),
              style: TextStyle(
                  color: Colors.white.withValues(alpha: .75),
                  fontWeight: FontWeight.w600)),
          const SizedBox(height: 4),
          Text('$days ${strings.t('dayUnit')}',
              style: const TextStyle(
                  color: Colors.white,
                  fontSize: 32,
                  fontWeight: FontWeight.w900)),
          const SizedBox(height: 18),
          Row(children: [
            _HeroMetric(label: strings.t('target'), value: '$target балл'),
            Container(
                width: 1,
                height: 38,
                color: Colors.white.withValues(alpha: .2),
                margin: const EdgeInsets.symmetric(horizontal: 22)),
            _HeroMetric(
                label: strings.t('average'),
                value: average == null ? '—' : '$average'),
          ]),
        ]),
      );
}

class _HeroMetric extends StatelessWidget {
  const _HeroMetric({required this.label, required this.value});
  final String label;
  final String value;
  @override
  Widget build(BuildContext context) => Expanded(
          child:
              Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label,
            style: TextStyle(
                color: Colors.white.withValues(alpha: .65), fontSize: 12)),
        const SizedBox(height: 4),
        Text(value,
            style: const TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.w800,
                fontSize: 16)),
      ]));
}

class _Action extends StatelessWidget {
  const _Action(
      {required this.icon,
      required this.title,
      required this.color,
      required this.onTap});
  final IconData icon;
  final String title;
  final Color color;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(22),
        child: SurfaceCard(
          padding: const EdgeInsets.all(15),
          child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Container(
                  padding: const EdgeInsets.all(9),
                  decoration: BoxDecoration(
                      color: color.withValues(alpha: .12),
                      borderRadius: BorderRadius.circular(13)),
                  child: Icon(icon, color: color, size: 21),
                ),
                Text(title,
                    maxLines: 2,
                    style: const TextStyle(
                        fontWeight: FontWeight.w800, height: 1.14)),
              ]),
        ),
      );
}

class _SubjectIcon extends StatelessWidget {
  const _SubjectIcon({required this.subject});
  final Subject subject;
  @override
  Widget build(BuildContext context) => Container(
        width: 42,
        height: 42,
        decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.primaryContainer,
            borderRadius: BorderRadius.circular(13)),
        child: Icon(
            switch (subject) {
              Subject.history => Icons.account_balance_rounded,
              Subject.reading => Icons.menu_book_rounded,
              Subject.mathLiteracy => Icons.calculate_outlined,
              Subject.mathematics => Icons.functions_rounded,
              Subject.informatics => Icons.code_rounded,
              _ => Icons.school_rounded,
            },
            color: Theme.of(context).colorScheme.primary,
            size: 20),
      );
}

class _Practice extends StatelessWidget {
  const _Practice({required this.strings});
  final AppStrings strings;
  @override
  Widget build(BuildContext context) => AppPage(
        child: ListView(children: [
          Text(strings.t('practice'),
              style: Theme.of(context)
                  .textTheme
                  .headlineMedium
                  ?.copyWith(fontWeight: FontWeight.w900)),
          const SizedBox(height: 20),
          for (final item in [
            (
              'full',
              Icons.fact_check_rounded,
              strings.t('examTitle'),
              '120 ${strings.t('questions')} • 240 ${strings.t('minutes')}'
            ),
            (
              'quick',
              Icons.flash_on_rounded,
              strings.t('quick'),
              '10 ${strings.t('questions')} • 20 ${strings.t('minutes')}'
            ),
            (
              'subject',
              Icons.layers_rounded,
              strings.language == AppLanguage.kk
                  ? 'Пәндік тест'
                  : 'Тест по предмету',
              strings.language == AppLanguage.kk
                  ? 'Пәнді таңдап, 10 сұрақ орындаңыз'
                  : 'Выберите предмет и ответьте на 10 вопросов'
            ),
            (
              'daily',
              Icons.calendar_today_rounded,
              strings.t('daily'),
              strings.language == AppLanguage.kk
                  ? 'Күн сайын жаңа тұрақты жинақ'
                  : 'Новый набор на каждый день'
            ),
            (
              'mistakes',
              Icons.refresh_rounded,
              strings.t('mistakes'),
              strings.language == AppLanguage.kk
                  ? 'Қате жауаптарды қайталау'
                  : 'Повторить неверные ответы'
            ),
          ])
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: InkWell(
                borderRadius: BorderRadius.circular(22),
                onTap: () {
                  switch (item.$1) {
                    case 'full':
                      Navigator.of(context).push(MaterialPageRoute(
                          builder: (_) => const ExamIntroScreen()));
                    case 'quick':
                      _openPractice(context, ExamMode.quick);
                    case 'subject':
                      _openPractice(context, ExamMode.subject);
                    case 'daily':
                      _openPractice(context, ExamMode.daily);
                    default:
                      _showUnavailable(context, strings.language);
                  }
                },
                child: SurfaceCard(
                    child: Row(children: [
                  Icon(item.$2, color: Theme.of(context).colorScheme.primary),
                  const SizedBox(width: 15),
                  Expanded(
                      child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                        Text(item.$3,
                            style: const TextStyle(
                                fontWeight: FontWeight.w800, fontSize: 16)),
                        const SizedBox(height: 4),
                        Text(item.$4,
                            style: TextStyle(
                                color: Theme.of(context)
                                    .colorScheme
                                    .onSurfaceVariant,
                                fontSize: 13)),
                      ])),
                  const Icon(Icons.chevron_right_rounded),
                ])),
              ),
            ),
        ]),
      );
}

class _Profile extends ConsumerWidget {
  const _Profile({required this.strings, required this.language});
  final AppStrings strings;
  final AppLanguage language;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final preferences = ref.watch(preferencesProvider).value;
    final combination =
        profileCombinationById(preferences?.getString('profile_combination'));
    return AppPage(
      child: ListView(children: [
        Text(strings.t('profile'),
            style: Theme.of(context)
                .textTheme
                .headlineMedium
                ?.copyWith(fontWeight: FontWeight.w900)),
        const SizedBox(height: 24),
        const Center(
            child: CircleAvatar(
                radius: 44,
                child: Text('Т',
                    style:
                        TextStyle(fontSize: 28, fontWeight: FontWeight.w900)))),
        const SizedBox(height: 12),
        const Center(
            child: Text('Қонақ',
                style: TextStyle(fontSize: 20, fontWeight: FontWeight.w900))),
        const SizedBox(height: 28),
        SurfaceCard(
            child: Column(children: [
          ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(Icons.language_rounded),
              title: const Text('Тіл / Язык'),
              trailing: DropdownButton<AppLanguage>(
                  value: language,
                  underline: const SizedBox(),
                  items: AppLanguage.values
                      .map((e) =>
                          DropdownMenuItem(value: e, child: Text(e.label)))
                      .toList(),
                  onChanged: (value) => value == null
                      ? null
                      : ref.read(languageProvider.notifier).set(value))),
          const Divider(),
          ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(Icons.dark_mode_outlined),
              title: const Text('Қараңғы режим'),
              trailing: IconButton(
                  onPressed: () =>
                      ref.read(themeModeProvider.notifier).toggle(),
                  icon: const Icon(Icons.swap_horiz_rounded))),
          const Divider(),
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(Icons.school_outlined),
            title: Text(language == AppLanguage.kk
                ? 'Бейіндік пәндер'
                : 'Профильные предметы'),
            subtitle: Text(
              '${combination.first.label(language.name)} + ${combination.second.label(language.name)}',
            ),
            trailing: const Icon(Icons.chevron_right_rounded),
            onTap: () => _chooseCombination(context, ref, language),
          ),
          const Divider(),
          ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(Icons.cloud_outlined),
              title: const Text('Бұлтпен синхрондау'),
              subtitle: const Text('Аккаунт қосылғанда қолжетімді'),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: () => Navigator.of(context)
                  .push(MaterialPageRoute(builder: (_) => const AuthScreen()))),
        ])),
      ]),
    );
  }
}

Future<void> _chooseCombination(
  BuildContext context,
  WidgetRef ref,
  AppLanguage language,
) async {
  final preferences = await ref.read(preferencesProvider.future);
  final current = profileCombinationById(
    preferences.getString('profile_combination'),
  );
  if (!context.mounted) return;
  final selected = await showModalBottomSheet<String>(
    context: context,
    showDragHandle: true,
    isScrollControlled: true,
    builder: (context) => SafeArea(
      child: SizedBox(
        height: MediaQuery.sizeOf(context).height * .75,
        child: ListView.separated(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
          itemCount: profileCombinations.length,
          separatorBuilder: (_, __) => const SizedBox(height: 8),
          itemBuilder: (context, index) {
            final item = profileCombinations[index];
            return ListTile(
              shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16)),
              tileColor: item.id == current.id
                  ? Theme.of(context).colorScheme.primaryContainer
                  : Theme.of(context).colorScheme.surfaceContainer,
              title: Text(item.first.label(language.name),
                  style: const TextStyle(fontWeight: FontWeight.w800)),
              subtitle: Text(item.second.label(language.name)),
              trailing: item.id == current.id
                  ? const Icon(Icons.check_circle_rounded)
                  : null,
              onTap: () => Navigator.pop(context, item.id),
            );
          },
        ),
      ),
    ),
  );
  if (selected == null || selected == current.id) return;
  await preferences.setString('profile_combination', selected);
  ref.invalidate(preferencesProvider);
}
