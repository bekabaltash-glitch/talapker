import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app.dart';
import '../../core/localization/app_strings.dart';
import '../../core/providers.dart';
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
                      Text('TALAPKER',
                          style: TextStyle(
                              color: Theme.of(context).colorScheme.onPrimaryContainer,
                              fontSize: 12,
                              letterSpacing: 1.5,
                              fontWeight: FontWeight.w700)),
                      const SizedBox(height: 8),
                      Text(strings.t('hello'),
                          style: Theme.of(context)
                              .textTheme
                              .headlineSmall
                              ?.copyWith(fontWeight: FontWeight.w600)),
                      const SizedBox(height: 3),
                      Text(language == AppLanguage.kk ? '$streak күндік серия' : '$streak дней подряд',
                          style: TextStyle(
                              color: Theme.of(context)
                                  .colorScheme
                                  .onSurfaceVariant,
                              fontWeight: FontWeight.w600)),
                    ])),
                Container(
                  width: 44,
                  height: 44,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: Theme.of(context).colorScheme.surface,
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: Theme.of(context).colorScheme.outlineVariant,
                    ),
                  ),
                  child: const Text('Т',
                      style: TextStyle(fontWeight: FontWeight.w700)),
                ),
              ]),
              const SizedBox(height: 24),
              _HeroCard(
                  days: days,
                  target: target,
                  average: average,
                  strings: strings),
              const SizedBox(height: 16),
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
              const SizedBox(height: 16),
              InkWell(
                borderRadius: BorderRadius.circular(18),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const SmartPlanScreen()),
                ),
                child: SurfaceCard(
                  padding: const EdgeInsets.all(24),
                  child: Row(children: [
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: Theme.of(context)
                            .colorScheme
                            .primary
                            .withValues(alpha: .10),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Icon(Icons.route_rounded,
                          color: Theme.of(context).colorScheme.primary),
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
                                fontSize: 15, fontWeight: FontWeight.w600),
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
              const SizedBox(height: 32),
              SectionHeader(title: strings.t('practice')),
              const SizedBox(height: 16),
              GridView.count(
                crossAxisCount: MediaQuery.sizeOf(context).width > 560 ? 4 : 2,
                mainAxisExtent: 136 * MediaQuery.textScalerOf(context).scale(1),
                crossAxisSpacing: 16,
                mainAxisSpacing: 16,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                children: [
                  _Action(
                      icon: Icons.flash_on_rounded,
                      title: strings.t('quick'),
                      onTap: () => _openPractice(context, ExamMode.quick)),
                  _Action(
                      icon: Icons.layers_rounded,
                      title: language == AppLanguage.kk
                          ? 'Пән бойынша'
                          : 'По предмету',
                      onTap: () => _openPractice(context, ExamMode.subject)),
                  _Action(
                      icon: Icons.refresh_rounded,
                      title: strings.t('mistakes'),
                      onTap: () => _showUnavailable(context, language)),
                  _Action(
                      icon: Icons.calendar_today_rounded,
                      title: strings.t('daily'),
                      onTap: () => _openPractice(context, ExamMode.daily)),
                ],
              ),
              const SizedBox(height: 32),
              SectionHeader(title: strings.t('progress')),
              const SizedBox(height: 16),
              SurfaceCard(
                padding: EdgeInsets.zero,
                child: Column(
                  children: [
                    for (var index = 0;
                        index < progressSubjects.length;
                        index++) ...[
                      Padding(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 15, vertical: 13),
                        child: Row(children: [
                          _SubjectIcon(subject: progressSubjects[index]),
                          const SizedBox(width: 12),
                          Expanded(
                              child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                Text(
                                    progressSubjects[index]
                                        .label(language.name),
                                    style: const TextStyle(
                                        fontWeight: FontWeight.w700)),
                                const SizedBox(height: 3),
                                Text(
                                  _subjectProgressText(progressSubjects[index],
                                      attempts, language),
                                  style: TextStyle(
                                      color: Theme.of(context)
                                          .colorScheme
                                          .onSurfaceVariant,
                                      fontSize: 12),
                                ),
                              ])),
                          Text(
                              _subjectProgressValue(
                                  progressSubjects[index], attempts),
                              style: const TextStyle(
                                  fontWeight: FontWeight.w600, fontSize: 16)),
                        ]),
                      ),
                      if (index != progressSubjects.length - 1)
                        const Divider(height: 1, indent: 69),
                    ],
                  ],
                ),
              ),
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
        padding: const EdgeInsets.all(24),
        decoration: BoxDecoration(
          color: Theme.of(context).colorScheme.secondaryContainer,
          borderRadius: BorderRadius.circular(24),
          border: Border.all(
            color: Theme.of(context).colorScheme.secondary.withValues(alpha: .25),
          ),
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(strings.t('days'),
              style: TextStyle(
                  color: Theme.of(context).colorScheme.onSurfaceVariant,
                  fontWeight: FontWeight.w700,
                  fontSize: 12)),
          const SizedBox(height: 8),
          Text('$days ${strings.t('dayUnit')}',
              style: TextStyle(
                  color: Theme.of(context).colorScheme.onSurface,
                  fontSize: 34,
                  height: 1,
                  fontWeight: FontWeight.w600)),
          const SizedBox(height: 24),
          Row(children: [
            _HeroMetric(label: strings.t('target'), value: '$target балл'),
            Container(
                width: 1,
                height: 38,
                color: Theme.of(context).colorScheme.outlineVariant,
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
                color: Theme.of(context).colorScheme.onSurfaceVariant,
                fontSize: 12)),
        const SizedBox(height: 4),
        Text(value,
            style: TextStyle(
                color: Theme.of(context).colorScheme.onSurface,
                fontWeight: FontWeight.w600,
                fontSize: 16)),
      ]));
}

class _Action extends StatelessWidget {
  const _Action({required this.icon, required this.title, required this.onTap});
  final IconData icon;
  final String title;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: SurfaceCard(
          padding: const EdgeInsets.all(16),
          child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Container(
                  padding: const EdgeInsets.all(9),
                  decoration: BoxDecoration(
                      color: Theme.of(context)
                          .colorScheme
                          .primary
                          .withValues(alpha: .09),
                      borderRadius: BorderRadius.circular(11)),
                  child: Icon(icon,
                      color: Theme.of(context).colorScheme.primary, size: 20),
                ),
                Text(title,
                    maxLines: 2,
                    style: const TextStyle(
                        fontWeight: FontWeight.w700, height: 1.14)),
              ]),
        ),
      );
}

class _SubjectIcon extends StatelessWidget {
  const _SubjectIcon({required this.subject});
  final Subject subject;
  @override
  Widget build(BuildContext context) => Container(
        width: 38,
        height: 38,
        decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.primary.withValues(alpha: .08),
            borderRadius: BorderRadius.circular(11)),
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
                  ?.copyWith(fontWeight: FontWeight.w600)),
          const SizedBox(height: 8),
          Text(
            strings.language == AppLanguage.kk
                ? 'Мақсатыңа сай форматты таңда'
                : 'Выберите формат под свою цель',
            style: TextStyle(
              color: Theme.of(context).colorScheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 24),
          InkWell(
            borderRadius: BorderRadius.circular(20),
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => const ExamIntroScreen()),
            ),
            child: Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.primaryContainer,
                borderRadius: BorderRadius.circular(24),
              ),
              child: Row(children: [
                Icon(Icons.fact_check_outlined,
                    color: Theme.of(context).colorScheme.onPrimaryContainer, size: 30),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(strings.t('examTitle'),
                          style: TextStyle(
                              color: Theme.of(context).colorScheme.onPrimaryContainer,
                              fontWeight: FontWeight.w600,
                              fontSize: 18)),
                      const SizedBox(height: 5),
                      Text(
                        '120 ${strings.t('questions')} • 240 ${strings.t('minutes')}',
                        style: TextStyle(
                            color: Theme.of(context).colorScheme.onSurfaceVariant,
                            fontSize: 13),
                      ),
                    ],
                  ),
                ),
                Icon(Icons.arrow_forward_rounded, color: Theme.of(context).colorScheme.onPrimaryContainer),
              ]),
            ),
          ),
          const SizedBox(height: 24),
          Text(
            strings.language == AppLanguage.kk
                ? 'Қысқа форматтар'
                : 'Короткие форматы',
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 8),
          SurfaceCard(
            padding: EdgeInsets.zero,
            child: Column(
              children: [
                for (var index = 0; index < 4; index++) ...[
                  _PracticeRow(
                    icon: [
                      Icons.flash_on_rounded,
                      Icons.layers_rounded,
                      Icons.calendar_today_rounded,
                      Icons.refresh_rounded,
                    ][index],
                    title: [
                      strings.t('quick'),
                      strings.language == AppLanguage.kk
                          ? 'Пәндік тест'
                          : 'Тест по предмету',
                      strings.t('daily'),
                      strings.t('mistakes'),
                    ][index],
                    subtitle: [
                      '10 ${strings.t('questions')} • 20 ${strings.t('minutes')}',
                      strings.language == AppLanguage.kk
                          ? 'Пәнді таңдап, 10 сұрақ орында'
                          : 'Выберите предмет и ответьте на 10 вопросов',
                      strings.language == AppLanguage.kk
                          ? 'Күн сайын жаңа жинақ'
                          : 'Новый набор каждый день',
                      strings.language == AppLanguage.kk
                          ? 'Қате жауаптарды қайталау'
                          : 'Повторить неверные ответы',
                    ][index],
                    onTap: () {
                      switch (index) {
                        case 0:
                          _openPractice(context, ExamMode.quick);
                        case 1:
                          _openPractice(context, ExamMode.subject);
                        case 2:
                          _openPractice(context, ExamMode.daily);
                        default:
                          _showUnavailable(context, strings.language);
                      }
                    },
                  ),
                  if (index != 3) const Divider(height: 1, indent: 60),
                ],
              ],
            ),
          ),
        ]),
      );
}

class _PracticeRow extends StatelessWidget {
  const _PracticeRow({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
          child: Row(children: [
            Icon(icon, color: Theme.of(context).colorScheme.primary, size: 22),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title,
                      style: const TextStyle(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 3),
                  Text(subtitle,
                      style: TextStyle(
                          color: Theme.of(context).colorScheme.onSurfaceVariant,
                          fontSize: 12)),
                ],
              ),
            ),
            const Icon(Icons.chevron_right_rounded, size: 20),
          ]),
        ),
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
                ?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 24),
        const Center(
            child: CircleAvatar(
                radius: 44,
                child: Text('Т',
                    style:
                        TextStyle(fontSize: 28, fontWeight: FontWeight.w700)))),
        const SizedBox(height: 16),
        const Center(
            child: Text('Қонақ',
                style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700))),
        const SizedBox(height: 32),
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
              title: Text(language == AppLanguage.kk ? 'Қараңғы режим' : 'Тёмная тема'),
              trailing: Switch.adaptive(
                  value: Theme.of(context).brightness == Brightness.dark,
                  onChanged: (enabled) => ref.read(themeModeProvider.notifier).setMode(
                    enabled ? ThemeMode.dark : ThemeMode.light,
                  ))),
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
                  style: const TextStyle(fontWeight: FontWeight.w600)),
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
