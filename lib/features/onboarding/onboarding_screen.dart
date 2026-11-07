import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app.dart';
import '../../core/localization/app_strings.dart';
import '../../core/providers.dart';
import '../../models/profile_combination.dart';
import '../../models/exam_models.dart';
import '../../widgets/app_scaffold.dart';
import '../home/home_screen.dart';

class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});
  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  final _controller = PageController();
  var _page = 0;
  var _target = 120;
  var _profileCombinationId = 'mathematics_informatics';
  DateTime _examDate = DateTime.now().add(const Duration(days: 83));

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final strings = AppStrings(language);
    return Scaffold(
      body: AppPage(
        child: Column(
          children: [
            Row(
              children: [
                Text('TALAPKER',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700, letterSpacing: 1.8)),
                const Spacer(),
                Text('${_page + 1}/4',
                    style: TextStyle(
                        color: Theme.of(context).colorScheme.onSurfaceVariant)),
              ],
            ),
            const SizedBox(height: 24),
            ClipRRect(
              borderRadius: BorderRadius.circular(99),
              child:
                  LinearProgressIndicator(value: (_page + 1) / 4, minHeight: 5),
            ),
            const SizedBox(height: 24),
            Expanded(
              child: PageView(
                controller: _controller,
                physics: const NeverScrollableScrollPhysics(),
                onPageChanged: (value) => setState(() => _page = value),
                children: [
                  _Welcome(language: language),
                  _Language(
                      language: language,
                      onChanged: (value) =>
                          ref.read(languageProvider.notifier).set(value)),
                  _ProfileSubjects(
                    language: language,
                    selectedId: _profileCombinationId,
                    onSelected: (value) =>
                        setState(() => _profileCombinationId = value),
                  ),
                  _Goal(
                      target: _target,
                      date: _examDate,
                      onTarget: (v) => setState(() => _target = v),
                      onDate: _pickDate),
                ],
              ),
            ),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: _continue,
              child:
                  Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                Text(_page == 3 ? strings.t('start') : strings.t('next')),
                const SizedBox(width: 8),
                const Icon(Icons.arrow_forward_rounded, size: 19),
              ]),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _pickDate() async {
    final date = await showDatePicker(
      context: context,
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(const Duration(days: 730)),
      initialDate: _examDate,
    );
    if (date != null) setState(() => _examDate = date);
  }

  Future<void> _continue() async {
    if (_page < 3) {
      await _controller.nextPage(
          duration: const Duration(milliseconds: 320),
          curve: Curves.easeOutCubic);
      return;
    }
    final prefs = await ref.read(preferencesProvider.future);
    await prefs.setBool('onboarding_complete', true);
    await prefs.setString('language', ref.read(languageProvider).name);
    await prefs.setInt('target_score', _target);
    await prefs.setString('profile_combination', _profileCombinationId);
    await prefs.setString('exam_date', _examDate.toIso8601String());
    if (mounted) {
      Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const HomeScreen()));
    }
  }
}

class _Welcome extends StatelessWidget {
  const _Welcome({required this.language});
  final AppLanguage language;
  @override
  Widget build(BuildContext context) {
    final kk = language == AppLanguage.kk;
    final features = [
      (
        Icons.fact_check_rounded,
        kk ? 'Нақты ҰБТ форматы' : 'Реальный формат ЕНТ'
      ),
      (
        Icons.query_stats_rounded,
        kk ? 'Толық статистика' : 'Полная статистика'
      ),
      (
        Icons.center_focus_strong_rounded,
        kk ? 'Әлсіз тақырыптарды анықтау' : 'Поиск слабых тем'
      ),
      (
        Icons.local_fire_department_rounded,
        kk ? 'Күнделікті дайындық' : 'Ежедневная подготовка'
      ),
    ];
    return ListView(padding: EdgeInsets.zero, children: [
      const SizedBox(height: 24),
      Container(
        width: 82,
        height: 82,
        decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.primary,
            borderRadius: BorderRadius.circular(27)),
        child: const Icon(Icons.auto_stories_rounded,
            color: Colors.white, size: 38),
      ),
      const SizedBox(height: 32),
      Text(AppStrings(language).t('tagline'),
          style: Theme.of(context)
              .textTheme
              .headlineMedium
              ?.copyWith(fontWeight: FontWeight.w700, height: 1.12)),
      const SizedBox(height: 32),
      ...features.map((item) => Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: SurfaceCard(
              padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 13),
              child: Row(children: [
                Icon(item.$1, color: Theme.of(context).colorScheme.primary),
                const SizedBox(width: 13),
                Expanded(child: Text(item.$2,
                    style: const TextStyle(fontWeight: FontWeight.w600))),
              ]),
            ),
          )),
      const SizedBox(height: 8),
    ]);
  }
}

class _Language extends StatelessWidget {
  const _Language({required this.language, required this.onChanged});
  final AppLanguage language;
  final ValueChanged<AppLanguage> onChanged;
  @override
  Widget build(BuildContext context) =>
      Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Spacer(),
        Text('Тілді таңдаңыз',
            style: Theme.of(context)
                .textTheme
                .headlineMedium
                ?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 8),
        Text('Выберите язык интерфейса',
            style: TextStyle(
                color: Theme.of(context).colorScheme.onSurfaceVariant)),
        const SizedBox(height: 32),
        ...AppLanguage.values.map((item) => Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: InkWell(
                borderRadius: BorderRadius.circular(22),
                onTap: () => onChanged(item),
                child: SurfaceCard(
                  color: item == language
                      ? Theme.of(context).colorScheme.primaryContainer
                      : null,
                  child: Row(children: [
                    Text(item == AppLanguage.kk ? 'ҚЗ' : 'РУ',
                        style: const TextStyle(fontWeight: FontWeight.w700)),
                    const SizedBox(width: 16),
                    Expanded(
                        child: Text(item.label,
                            style: const TextStyle(
                                fontSize: 17, fontWeight: FontWeight.w700))),
                    Icon(
                        item == language
                            ? Icons.check_circle_rounded
                            : Icons.circle_outlined,
                        color: Theme.of(context).colorScheme.primary),
                  ]),
                ),
              ),
            )),
        const Spacer(flex: 2),
      ]);
}

class _ProfileSubjects extends StatelessWidget {
  const _ProfileSubjects({
    required this.language,
    required this.selectedId,
    required this.onSelected,
  });

  final AppLanguage language;
  final String selectedId;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) =>
      Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const SizedBox(height: 24),
        Text('Бейіндік пәндер',
            style: Theme.of(context)
                .textTheme
                .headlineMedium
                ?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 8),
        Text(
          language == AppLanguage.kk
              ? 'ҰТО бекіткен комбинацияны таңдаңыз'
              : 'Выберите официальную комбинацию НЦТ',
          style:
              TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant),
        ),
        const SizedBox(height: 16),
        Expanded(
          child: ListView.separated(
            padding: const EdgeInsets.only(bottom: 8),
            itemCount: profileCombinations.length,
            separatorBuilder: (_, __) => const SizedBox(height: 9),
            itemBuilder: (context, index) {
              final combination = profileCombinations[index];
              final selected = combination.id == selectedId;
              return InkWell(
                borderRadius: BorderRadius.circular(20),
                onTap: () => onSelected(combination.id),
                child: SurfaceCard(
                  padding: const EdgeInsets.all(16),
                  color: selected
                      ? Theme.of(context).colorScheme.primaryContainer
                      : null,
                  child: Row(children: [
                    Container(
                      width: 40,
                      height: 40,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: Theme.of(context)
                            .colorScheme
                            .primary
                            .withValues(alpha: .11),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text('${index + 1}',
                          style: TextStyle(
                              color: Theme.of(context).colorScheme.onPrimaryContainer,
                              fontWeight: FontWeight.w700)),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                        child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                          Text(combination.first.label(language.name),
                              style:
                                  const TextStyle(fontWeight: FontWeight.w600)),
                          const SizedBox(height: 3),
                          Text(combination.second.label(language.name),
                              style: TextStyle(
                                  color: Theme.of(context)
                                      .colorScheme
                                      .onSurfaceVariant,
                                  fontSize: 13)),
                        ])),
                    if (combination.recommended && !selected)
                      const Pill(label: 'Ұсынылады'),
                    if (selected)
                      Icon(Icons.check_circle_rounded,
                          color: Theme.of(context).colorScheme.primary),
                  ]),
                ),
              );
            },
          ),
        ),
      ]);
}

class _Goal extends StatelessWidget {
  const _Goal(
      {required this.target,
      required this.date,
      required this.onTarget,
      required this.onDate});
  final int target;
  final DateTime date;
  final ValueChanged<int> onTarget;
  final VoidCallback onDate;
  @override
  Widget build(BuildContext context) =>
      Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Spacer(),
        Text('Мақсатыңды белгіле',
            style: Theme.of(context)
                .textTheme
                .headlineMedium
                ?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 24),
        Text('Мақсатты балл',
            style: Theme.of(context)
                .textTheme
                .titleMedium
                ?.copyWith(fontWeight: FontWeight.w600)),
        const SizedBox(height: 16),
        Wrap(
            spacing: 9,
            children: [80, 100, 120, 130]
                .map((value) => ChoiceChip(
                    label: Text(value == 130 ? '130+' : '$value'),
                    selected: target == value,
                    onSelected: (_) => onTarget(value)))
                .toList()),
        const SizedBox(height: 32),
        Text('ҰБТ күні',
            style: Theme.of(context)
                .textTheme
                .titleMedium
                ?.copyWith(fontWeight: FontWeight.w600)),
        const SizedBox(height: 16),
        InkWell(
          onTap: onDate,
          borderRadius: BorderRadius.circular(22),
          child: SurfaceCard(
              child: Row(children: [
            Icon(Icons.calendar_month_rounded,
                color: Theme.of(context).colorScheme.primary),
            const SizedBox(width: 14),
            Text(
                '${date.day}.${date.month.toString().padLeft(2, '0')}.${date.year}',
                style:
                    const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
            const Spacer(),
            const Icon(Icons.chevron_right_rounded),
          ])),
        ),
        const Spacer(flex: 2),
      ]);
}
