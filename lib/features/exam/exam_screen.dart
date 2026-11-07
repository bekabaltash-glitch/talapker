import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app.dart';
import '../../core/localization/app_strings.dart';
import '../../models/exam_models.dart';
import '../../widgets/app_scaffold.dart';
import '../results/result_screen.dart';
import 'exam_controller.dart';

class ExamScreen extends ConsumerStatefulWidget {
  const ExamScreen({super.key});

  @override
  ConsumerState<ExamScreen> createState() => _ExamScreenState();
}

class _ExamScreenState extends ConsumerState<ExamScreen> {
  Timer? _timer;
  Duration _remaining = Duration.zero;
  final _shownWarnings = <int>{};

  @override
  void initState() {
    super.initState();
    _tick();
    _timer = Timer.periodic(const Duration(seconds: 1), (_) => _tick());
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _tick() {
    final session = ref.read(examControllerProvider);
    if (session == null) return;
    final remaining = session.endsAt.difference(DateTime.now());
    if (remaining.isNegative) {
      _timer?.cancel();
      _finish(auto: true);
      return;
    }
    if (mounted) setState(() => _remaining = remaining);
    final minutes = remaining.inMinutes;
    if ({60, 30, 10, 5, 1}.contains(minutes) &&
        !_shownWarnings.contains(minutes)) {
      _shownWarnings.add(minutes);
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        final language = ref.read(languageProvider);
        final message = language == AppLanguage.kk
            ? '$minutes минут қалды'
            : 'Осталось $minutes минут';
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(message), behavior: SnackBarBehavior.floating),
        );
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(examControllerProvider);
    final language = ref.watch(languageProvider);
    final strings = AppStrings(language);
    if (session == null) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    final currentQuestion = session.questions[session.currentIndex];
    final subjectIndices = <int>[
      for (var i = 0; i < session.questions.length; i++)
        if (session.questions[i].subject == currentQuestion.subject) i,
    ];
    if (subjectIndices.isEmpty) {
      return const Scaffold(body: Center(child: Text('Бұл пәнде сұрақ жоқ')));
    }

    final localIndex = subjectIndices.indexOf(session.currentIndex);
    final question = currentQuestion;
    final selected = session.answers[question.id] ?? const <String>{};

    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        titleSpacing: 4,
        title: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(question.subject.label(language.name),
              style:
                  const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
          Text('${localIndex + 1} / ${subjectIndices.length}',
              style: TextStyle(
                  fontSize: 12,
                  color: Theme.of(context).colorScheme.onSurfaceVariant)),
        ]),
        actions: [
          Container(
            margin: const EdgeInsets.only(right: 16),
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
            decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.surface,
                borderRadius: BorderRadius.circular(99)),
            child: Row(children: [
              Icon(Icons.timer_outlined,
                  size: 17,
                  color: _remaining.inMinutes < 10
                      ? Theme.of(context).colorScheme.error
                      : null),
              const SizedBox(width: 6),
              Text(_format(_remaining),
                  style: const TextStyle(
                      fontWeight: FontWeight.w600,
                      fontFeatures: [FontFeature.tabularFigures()])),
            ]),
          ),
        ],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(4),
          child: LinearProgressIndicator(
              value: (localIndex + 1) / subjectIndices.length, minHeight: 4),
        ),
      ),
      body: AppPage(
        padding: const EdgeInsets.fromLTRB(20, 18, 20, 12),
        child: Column(children: [
          Expanded(
            child: ListView(children: [
              Row(children: [
                Pill(
                    label: _difficulty(question.difficulty, language),
                    icon: Icons.signal_cellular_alt_rounded),
                const Spacer(),
                IconButton(
                  onPressed: () =>
                      ref.read(examControllerProvider.notifier).toggleFlag(),
                  icon: Icon(session.flagged.contains(question.id)
                      ? Icons.bookmark_rounded
                      : Icons.bookmark_border_rounded),
                  tooltip: strings.t('flag'),
                ),
                IconButton(
                  onPressed: () => _showNavigator(session, subjectIndices),
                  icon: const Icon(Icons.grid_view_rounded),
                  tooltip: language == AppLanguage.kk
                      ? 'Сұрақтар навигаторы'
                      : 'Навигатор вопросов',
                ),
              ]),
              const SizedBox(height: 16),
              if (question.type == QuestionType.multipleChoice ||
                  question.type == QuestionType.contextMultiple ||
                  question.type == QuestionType.matching) ...[
                Container(
                  width: double.infinity,
                  padding:
                      const EdgeInsets.symmetric(horizontal: 13, vertical: 10),
                  decoration: BoxDecoration(
                    color: Theme.of(context)
                        .colorScheme
                        .secondaryContainer
                        .withValues(alpha: .55),
                    borderRadius: BorderRadius.circular(13),
                  ),
                  child: Row(children: [
                    const Icon(Icons.rule_rounded, size: 19),
                    const SizedBox(width: 9),
                    Expanded(
                      child: Text(
                        language == AppLanguage.kk
                            ? 'Бұл тапсырмада екі дұрыс жауап бар.'
                            : 'В этом задании два правильных ответа.',
                        style: const TextStyle(
                            fontSize: 12, fontWeight: FontWeight.w700),
                      ),
                    ),
                  ]),
                ),
                const SizedBox(height: 8),
              ],
              SurfaceCard(
                padding: const EdgeInsets.all(24),
                child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (question.context != null) ...[
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                              color: Theme.of(context)
                                  .colorScheme
                                  .primaryContainer
                                  .withValues(alpha: .55),
                              borderRadius: BorderRadius.circular(14)),
                          child: Text(question.context!,
                              style: const TextStyle(height: 1.45)),
                        ),
                        const SizedBox(height: 24),
                      ],
                      Text(question.displayText,
                          style: Theme.of(context)
                              .textTheme
                              .titleLarge
                              ?.copyWith(
                                  fontWeight: FontWeight.w600, height: 1.3)),
                      if (question.code != null) ...[
                        const SizedBox(height: 16),
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                              color: const Color(0xFF131A28),
                              borderRadius: BorderRadius.circular(14)),
                          child: Text(question.code!,
                              style: const TextStyle(
                                  color: Color(0xFFD7E3FF),
                                  fontFamily: 'monospace',
                                  height: 1.55)),
                        ),
                      ],
                    ]),
              ),
              const SizedBox(height: 16),
              ...question.options.map(
                (option) => _Option(
                  option: option,
                  selected: selected.contains(option.id),
                  multi: question.type == QuestionType.multipleChoice ||
                      question.type == QuestionType.contextMultiple ||
                      question.type == QuestionType.matching,
                  onTap: () => ref
                      .read(examControllerProvider.notifier)
                      .answer(option.id),
                ),
              ),
            ]),
          ),
          const SizedBox(height: 8),
          Row(children: [
            Expanded(
              child: OutlinedButton.icon(
                onPressed: session.currentIndex == 0
                    ? null
                    : () => ref
                        .read(examControllerProvider.notifier)
                        .goTo(session.currentIndex - 1),
                icon: const Icon(Icons.arrow_back_rounded),
                label: Text(strings.t('previous')),
                style: OutlinedButton.styleFrom(
                    minimumSize: const Size(40, 52),
                    shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(15))),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: FilledButton(
                onPressed: session.currentIndex == session.questions.length - 1
                    ? () => _finish()
                    : () => ref
                        .read(examControllerProvider.notifier)
                        .goTo(session.currentIndex + 1),
                child: Text(
                  session.currentIndex == session.questions.length - 1
                      ? strings.t('submit')
                      : strings.t('nextQuestion'),
                ),
              ),
            ),
          ]),
        ]),
      ),
    );
  }

  Future<void> _showNavigator(
      ExamSession session, List<int> subjectIndices) async {
    final language = ref.read(languageProvider);
    final picked = await showModalBottomSheet<int>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (context) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Text(
              '${session.questions[subjectIndices.first].subject.label(language.name)} · ${language == AppLanguage.kk ? 'Сұрақтар' : 'Вопросы'}',
              style: Theme.of(context)
                  .textTheme
                  .titleLarge
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 24),
            Flexible(
              child: GridView.builder(
                shrinkWrap: true,
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 6, crossAxisSpacing: 8, mainAxisSpacing: 8),
                itemCount: subjectIndices.length,
                itemBuilder: (_, index) {
                  final globalIndex = subjectIndices[index];
                  final question = session.questions[globalIndex];
                  final answered =
                      session.answers[question.id]?.isNotEmpty == true;
                  final flagged = session.flagged.contains(question.id);
                  final current = session.currentIndex == globalIndex;
                  return InkWell(
                    onTap: () => Navigator.pop(context, globalIndex),
                    borderRadius: BorderRadius.circular(11),
                    child: Container(
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: current
                            ? Theme.of(context).colorScheme.primary
                            : answered
                                ? Theme.of(context).colorScheme.primaryContainer
                                : Theme.of(context)
                                    .colorScheme
                                    .surfaceContainerHighest,
                        border: flagged
                            ? Border.all(color: Theme.of(context).colorScheme.onSecondaryContainer, width: 2)
                            : null,
                        borderRadius: BorderRadius.circular(11),
                      ),
                      child: Text('${index + 1}',
                          style: TextStyle(
                              fontWeight: FontWeight.w600,
                              color: current ? Colors.white : null)),
                    ),
                  );
                },
              ),
            ),
          ]),
        ),
      ),
    );
    if (picked != null) {
      await ref.read(examControllerProvider.notifier).goTo(picked);
    }
  }

  Future<void> _finish({bool auto = false}) async {
    final session = ref.read(examControllerProvider);
    if (session == null || !mounted) return;
    if (!auto) {
      final unanswered = session.questions
          .where((question) => session.answers[question.id]?.isNotEmpty != true)
          .length;
      final language = ref.read(languageProvider);
      final confirmed = await showDialog<bool>(
            context: context,
            builder: (context) => AlertDialog(
              title: Text(language == AppLanguage.kk
                  ? 'Тестті аяқтау керек пе?'
                  : 'Завершить тест?'),
              content: Text(
                unanswered == 0
                    ? (language == AppLanguage.kk
                        ? 'Барлық сұраққа жауап берілді.'
                        : 'Вы ответили на все вопросы.')
                    : (language == AppLanguage.kk
                        ? '$unanswered сұрақ жауапсыз қалды.'
                        : 'Осталось без ответа: $unanswered.'),
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(context, false),
                  child: Text(language == AppLanguage.kk ? 'Қайту' : 'Назад'),
                ),
                FilledButton(
                  onPressed: () => Navigator.pop(context, true),
                  child:
                      Text(language == AppLanguage.kk ? 'Аяқтау' : 'Завершить'),
                ),
              ],
            ),
          ) ??
          false;
      if (!confirmed) return;
    }
    _timer?.cancel();
    await ref.read(examControllerProvider.notifier).finish();
    if (mounted) {
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => ResultScreen(session: session)),
      );
    }
  }

  String _format(Duration value) {
    final seconds = value.inSeconds.clamp(0, 999999);
    final hours = seconds ~/ 3600;
    final minutes = seconds % 3600 ~/ 60;
    final remainder = seconds % 60;
    return '${hours.toString().padLeft(2, '0')}:${minutes.toString().padLeft(2, '0')}:${remainder.toString().padLeft(2, '0')}';
  }

  String _difficulty(Difficulty value, AppLanguage language) =>
      switch ((value, language)) {
        (Difficulty.easy, AppLanguage.ru) => 'Базовый',
        (Difficulty.medium, AppLanguage.ru) => 'Средний',
        (Difficulty.hard, AppLanguage.ru) => 'Сложный',
        (Difficulty.easy, _) => 'Базалық',
        (Difficulty.medium, _) => 'Орташа',
        (Difficulty.hard, _) => 'Жоғары',
      };
}

class _Option extends StatelessWidget {
  const _Option(
      {required this.option,
      required this.selected,
      required this.multi,
      required this.onTap});

  final QuestionOption option;
  final bool selected;
  final bool multi;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 10),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(18),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 180),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: selected
                  ? Theme.of(context).colorScheme.primaryContainer
                  : Theme.of(context).colorScheme.surface,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                  color: selected
                      ? Theme.of(context).colorScheme.primary
                      : Theme.of(context).colorScheme.outlineVariant),
            ),
            child: Row(children: [
              AnimatedContainer(
                duration: const Duration(milliseconds: 180),
                width: 34,
                height: 34,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: selected
                      ? Theme.of(context).colorScheme.primary
                      : Theme.of(context).colorScheme.surfaceContainerHighest,
                  borderRadius: BorderRadius.circular(multi ? 10 : 17),
                ),
                child: Text(option.id,
                    style: TextStyle(
                        fontWeight: FontWeight.w700,
                        color: selected ? Colors.white : null)),
              ),
              const SizedBox(width: 13),
              Expanded(
                  child: Text(option.text,
                      style: const TextStyle(
                          fontWeight: FontWeight.w600, height: 1.35))),
              if (selected)
                Icon(Icons.check_rounded,
                    color: Theme.of(context).colorScheme.primary),
            ]),
          ),
        ),
      );
}
