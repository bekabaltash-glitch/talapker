import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app.dart';
import '../../core/localization/app_strings.dart';
import '../../core/providers.dart';
import '../../models/exam_models.dart';
import '../../widgets/app_scaffold.dart';
import 'exam_controller.dart';
import 'exam_screen.dart';

class PracticeSetupScreen extends ConsumerStatefulWidget {
  const PracticeSetupScreen({
    required this.mode,
    this.initialSubject,
    super.key,
  });

  final ExamMode mode;
  final Subject? initialSubject;

  @override
  ConsumerState<PracticeSetupScreen> createState() =>
      _PracticeSetupScreenState();
}

class _PracticeSetupScreenState extends ConsumerState<PracticeSetupScreen> {
  Subject? _subject;
  bool _loading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _subject = widget.initialSubject;
  }

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final subjects = Subject.values;
    _subject ??= subjects.first;
    final title = switch (widget.mode) {
      ExamMode.quick =>
        language == AppLanguage.kk ? 'Жылдам тест' : 'Быстрый тест',
      ExamMode.daily =>
        language == AppLanguage.kk ? 'Күнделікті тест' : 'Ежедневный тест',
      _ => language == AppLanguage.kk ? 'Пәндік тест' : 'Тест по предмету',
    };

    return Scaffold(
      appBar: AppBar(backgroundColor: Colors.transparent, title: Text(title)),
      body: AppPage(
        child: ListView(children: [
          SurfaceCard(
            child: Row(children: [
              Icon(_icon,
                  color: Theme.of(context).colorScheme.primary, size: 32),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title,
                        style: const TextStyle(
                            fontSize: 18, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 4),
                    Text(
                      language == AppLanguage.kk
                          ? '10 сұрақ · 20 минут · нәтиже сақталады'
                          : '10 вопросов · 20 минут · результат сохраняется',
                      style: TextStyle(
                          color:
                              Theme.of(context).colorScheme.onSurfaceVariant),
                    ),
                  ],
                ),
              ),
            ]),
          ),
          if (widget.mode == ExamMode.subject) ...[
            const SizedBox(height: 24),
            Text(
              language == AppLanguage.kk
                  ? 'Пәнді таңдаңыз'
                  : 'Выберите предмет',
              style: Theme.of(context)
                  .textTheme
                  .titleLarge
                  ?.copyWith(fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 16),
            SurfaceCard(
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  for (var index = 0; index < subjects.length; index++) ...[
                    InkWell(
                      onTap: () => setState(() => _subject = subjects[index]),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 160),
                        color: _subject == subjects[index]
                            ? Theme.of(context)
                                .colorScheme
                                .primary
                                .withValues(alpha: .07)
                            : Colors.transparent,
                        padding: const EdgeInsets.symmetric(
                            horizontal: 15, vertical: 13),
                        child: Row(children: [
                          Icon(_subjectIcon(subjects[index]),
                              size: 21,
                              color: Theme.of(context).colorScheme.primary),
                          const SizedBox(width: 13),
                          Expanded(
                            child: Text(subjects[index].label(language.name),
                                style: const TextStyle(
                                    fontWeight: FontWeight.w700)),
                          ),
                          Icon(
                            _subject == subjects[index]
                                ? Icons.check_circle_rounded
                                : Icons.circle_outlined,
                            size: 21,
                            color: _subject == subjects[index]
                                ? Theme.of(context).colorScheme.primary
                                : Theme.of(context).colorScheme.outlineVariant,
                          ),
                        ]),
                      ),
                    ),
                    if (index != subjects.length - 1)
                      const Divider(height: 1, indent: 49),
                  ],
                ],
              ),
            ),
          ],
          if (widget.mode == ExamMode.daily) ...[
            const SizedBox(height: 24),
            SurfaceCard(
              child: Row(children: [
                const Icon(Icons.event_available_rounded),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    language == AppLanguage.kk
                        ? 'Бүгін барлық оқушыға бірдей тұрақты сұрақтар жинағы беріледі.'
                        : 'Сегодня всем ученикам предлагается один и тот же набор вопросов.',
                  ),
                ),
              ]),
            ),
          ],
          if (_error != null) ...[
            const SizedBox(height: 16),
            Text(_error!,
                style: TextStyle(color: Theme.of(context).colorScheme.error)),
          ],
          const SizedBox(height: 24),
          FilledButton.icon(
            onPressed: _loading ? null : _start,
            icon: _loading
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(
                        strokeWidth: 2, color: Colors.white),
                  )
                : const Icon(Icons.play_arrow_rounded),
            label: Text(language == AppLanguage.kk ? 'Бастау' : 'Начать'),
          ),
        ]),
      ),
    );
  }

  IconData get _icon => switch (widget.mode) {
        ExamMode.quick => Icons.flash_on_rounded,
        ExamMode.daily => Icons.calendar_today_rounded,
        _ => Icons.school_rounded,
      };

  Future<void> _start() async {
    final active = await ref.read(activeExamProvider.future);
    if (active != null && mounted) {
      final replace = await showDialog<bool>(
            context: context,
            builder: (context) => AlertDialog(
              title: const Text('Белсенді тест бар'),
              content: const Text(
                  'Жаңа тест басталса, сақталған белсенді тест ауыстырылады.'),
              actions: [
                TextButton(
                    onPressed: () => Navigator.pop(context, false),
                    child: const Text('Бас тарту')),
                FilledButton(
                    onPressed: () => Navigator.pop(context, true),
                    child: const Text('Жаңа тест бастау')),
              ],
            ),
          ) ??
          false;
      if (!replace) return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      await ref.read(examControllerProvider.notifier).createPractice(
            mode: widget.mode,
            subject: widget.mode == ExamMode.subject ? _subject : null,
          );
      if (mounted) {
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const ExamScreen()),
        );
      }
    } catch (error) {
      if (mounted) setState(() => _error = 'Тестті ашу мүмкін болмады: $error');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  IconData _subjectIcon(Subject subject) => switch (subject) {
        Subject.history ||
        Subject.worldHistory =>
          Icons.account_balance_rounded,
        Subject.reading ||
        Subject.kazakhLanguage ||
        Subject.russianLanguage =>
          Icons.menu_book_rounded,
        Subject.mathLiteracy || Subject.mathematics => Icons.functions_rounded,
        Subject.informatics => Icons.code_rounded,
        Subject.physics => Icons.bolt_rounded,
        Subject.chemistry => Icons.science_rounded,
        Subject.biology => Icons.biotech_rounded,
        Subject.geography => Icons.public_rounded,
        Subject.foreignLanguage => Icons.translate_rounded,
        Subject.law => Icons.gavel_rounded,
        Subject.kazakhLiterature ||
        Subject.russianLiterature =>
          Icons.auto_stories_rounded,
      };
}
