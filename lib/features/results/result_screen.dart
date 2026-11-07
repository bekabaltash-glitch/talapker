import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app.dart';
import '../../core/localization/app_strings.dart';
import '../../core/providers.dart';
import '../../core/theme/app_theme.dart';
import '../../models/exam_models.dart';
import '../../widgets/app_scaffold.dart';

class ResultScreen extends ConsumerWidget {
  const ResultScreen({required this.session, super.key});
  final ExamSession session;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final result = ref.read(examEngineProvider).score(session);
    final language = ref.watch(languageProvider);
    final strings = AppStrings(language);
    final spent = DateTime.now().difference(session.startedAt);
    final resultSubjects = <Subject>[];
    for (final question in session.questions) {
      if (!resultSubjects.contains(question.subject)) {
        resultSubjects.add(question.subject);
      }
    }
    final mistakes = session.questions.where((q) {
      final answer = session.answers[q.id];
      return answer == null || answer.isEmpty || !q.isCorrect(answer);
    }).toList();
    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: false,
        backgroundColor: Colors.transparent,
        title: Text(session.mode == ExamMode.full
            ? strings.t('result')
            : (language == AppLanguage.kk
                ? 'Тест нәтижесі'
                : 'Результат теста')),
        actions: [
          IconButton(
              onPressed: () => Navigator.of(context).pop(),
              icon: const Icon(Icons.close_rounded))
        ],
      ),
      body: AppPage(
        child: ListView(children: [
          SurfaceCard(
            padding: const EdgeInsets.all(24),
            child: Column(children: [
              SizedBox(
                width: 180,
                height: 180,
                child: Stack(alignment: Alignment.center, children: [
                  TweenAnimationBuilder<double>(
                    tween: Tween(begin: 0, end: result.percentage),
                    duration: const Duration(milliseconds: 1100),
                    curve: Curves.easeOutCubic,
                    builder: (_, value, __) => CircularProgressIndicator(
                        value: value,
                        strokeWidth: 13,
                        strokeCap: StrokeCap.round,
                        backgroundColor: Theme.of(context)
                            .colorScheme
                            .surfaceContainerHighest),
                  ),
                  Column(mainAxisSize: MainAxisSize.min, children: [
                    TweenAnimationBuilder<int>(
                      tween: IntTween(begin: 0, end: result.score),
                      duration: const Duration(milliseconds: 900),
                      builder: (_, value, __) => Text('$value',
                          style: Theme.of(context)
                              .textTheme
                              .displaySmall
                              ?.copyWith(fontWeight: FontWeight.w700)),
                    ),
                    Text('/ ${result.maxScore}',
                        style: TextStyle(
                            color:
                                Theme.of(context).colorScheme.onSurfaceVariant,
                            fontWeight: FontWeight.w700)),
                  ]),
                ]),
              ),
              const SizedBox(height: 16),
              Text('${(result.percentage * 100).round()}%',
                  style: TextStyle(
                      color: Theme.of(context).colorScheme.onPrimaryContainer,
                      fontWeight: FontWeight.w700,
                      fontSize: 18)),
              const SizedBox(height: 24),
              Row(children: [
                Expanded(
                    child: _Stat(
                        label: strings.t('correct'),
                        value: '${result.correct}',
                        color: AppColors.success)),
                Expanded(
                    child: _Stat(
                        label: strings.t('incorrect'),
                        value: '${result.incorrect}',
                        color: AppColors.danger)),
                Expanded(
                    child: _Stat(
                        label: strings.t('unanswered'),
                        value: '${result.unanswered}',
                        color: AppColors.warning)),
                Expanded(
                    child: _Stat(
                        label: strings.t('timeSpent'),
                        value: '${spent.inHours}с ${spent.inMinutes % 60}м',
                        color: Theme.of(context).colorScheme.primary)),
              ]),
            ]),
          ),
          const SizedBox(height: 24),
          Text('Пәндер нәтижесі',
              style: Theme.of(context)
                  .textTheme
                  .titleLarge
                  ?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 16),
          SurfaceCard(
              child: Column(children: [
            for (var i = 0; i < resultSubjects.length; i++) ...[
              _SubjectResult(
                  subject: resultSubjects[i],
                  score: result.bySubject[resultSubjects[i]]!,
                  maximum: session.questions
                      .where(
                          (question) => question.subject == resultSubjects[i])
                      .fold<int>(0, (sum, question) => sum + question.points),
                  language: language),
              if (i != resultSubjects.length - 1) const Divider(height: 22),
            ],
          ])),
          const SizedBox(height: 24),
          Text(strings.t('review'),
              style: Theme.of(context)
                  .textTheme
                  .titleLarge
                  ?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 16),
          if (mistakes.isEmpty)
            SurfaceCard(
                child: Row(children: [
              const Icon(Icons.verified_rounded, color: AppColors.success),
              const SizedBox(width: 12),
              Expanded(
                  child: Text(language == AppLanguage.kk
                      ? 'Қате жауап жоқ — керемет жұмыс!'
                      : 'Нет неправильных ответов — отличная работа!')),
            ]))
          else
            ...mistakes.map((question) => Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: ExpansionTile(
                    tilePadding:
                        const EdgeInsets.symmetric(horizontal: 16, vertical: 5),
                    childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                    shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(20)),
                    collapsedShape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(20)),
                    backgroundColor: Theme.of(context).colorScheme.surface,
                    collapsedBackgroundColor:
                        Theme.of(context).colorScheme.surface,
                    title: Text(question.displayText,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text(question.subject.label(language.name),
                        style: TextStyle(
                            color: Theme.of(context).colorScheme.error)),
                    children: [
                      Align(
                          alignment: Alignment.centerLeft,
                          child: Text(
                              'Сіздің жауабыңыз: ${_answerTexts(question, session.answers[question.id] ?? const {})}')),
                      const SizedBox(height: 8),
                      Align(
                          alignment: Alignment.centerLeft,
                          child: Text(
                              'Дұрыс жауап: ${_answerTexts(question, question.correctAnswers)}',
                              style: const TextStyle(
                                  color: AppColors.success,
                                  fontWeight: FontWeight.w700))),
                      const SizedBox(height: 8),
                      Align(
                          alignment: Alignment.centerLeft,
                          child: Text(question.explanation,
                              style: const TextStyle(height: 1.45))),
                    ],
                  ),
                )),
          const SizedBox(height: 24),
          FilledButton(
              onPressed: () => Navigator.of(context).pop(),
              child: Text(strings.t('home'))),
        ]),
      ),
    );
  }
}

String _answerTexts(Question question, Set<String> ids) {
  if (ids.isEmpty) return '—';
  return ids.map((id) {
    final option = question.options.where((item) => item.id == id);
    return option.isEmpty ? id : '$id. ${option.first.text}';
  }).join('; ');
}

class _Stat extends StatelessWidget {
  const _Stat({required this.label, required this.value, required this.color});
  final String label;
  final String value;
  final Color color;
  @override
  Widget build(BuildContext context) => Column(children: [
        Text(value,
            style: TextStyle(
                fontWeight: FontWeight.w700, color: color, fontSize: 17)),
        const SizedBox(height: 4),
        Text(label,
            textAlign: TextAlign.center,
            style: TextStyle(
                fontSize: 10,
                color: Theme.of(context).colorScheme.onSurfaceVariant)),
      ]);
}

class _SubjectResult extends StatelessWidget {
  const _SubjectResult(
      {required this.subject,
      required this.score,
      required this.maximum,
      required this.language});
  final Subject subject;
  final int score;
  final int maximum;
  final AppLanguage language;
  @override
  Widget build(BuildContext context) {
    final value = maximum == 0 ? 0.0 : score / maximum;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(children: [
        Expanded(
            child: Text(subject.label(language.name),
                style: const TextStyle(fontWeight: FontWeight.w700))),
        Text('$score / $maximum',
            style: const TextStyle(fontWeight: FontWeight.w700)),
      ]),
      const SizedBox(height: 9),
      ClipRRect(
          borderRadius: BorderRadius.circular(99),
          child: LinearProgressIndicator(value: value, minHeight: 7)),
    ]);
  }
}
