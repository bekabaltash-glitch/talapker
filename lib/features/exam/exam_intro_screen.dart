import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app.dart';
import '../../core/localization/app_strings.dart';
import '../../core/providers.dart';
import '../../models/exam_models.dart';
import '../../models/profile_combination.dart';
import '../../services/exam_engine.dart';
import '../../widgets/app_scaffold.dart';
import 'exam_controller.dart';
import 'exam_screen.dart';

class ExamIntroScreen extends ConsumerStatefulWidget {
  const ExamIntroScreen({super.key});
  @override
  ConsumerState<ExamIntroScreen> createState() => _ExamIntroScreenState();
}

class _ExamIntroScreenState extends ConsumerState<ExamIntroScreen> {
  var _loading = false;
  String? _error;

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final strings = AppStrings(language);
    final preferences = ref.watch(preferencesProvider).value;
    final combination =
        profileCombinationById(preferences?.getString('profile_combination'));
    final examSubjects = [
      ...ExamEngine.mandatorySubjects,
      ...combination.subjects
    ];
    return Scaffold(
      appBar: AppBar(
          backgroundColor: Colors.transparent,
          title: Text(strings.t('examTitle'))),
      body: AppPage(
        child: ListView(children: [
          const SizedBox(height: 8),
          Container(
            height: 164,
            decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.primaryContainer,
                borderRadius: BorderRadius.circular(28)),
            child: Stack(children: [
              Positioned(
                  right: -15,
                  bottom: -25,
                  child: Icon(Icons.fact_check_rounded,
                      size: 150,
                      color: Theme.of(context)
                          .colorScheme
                          .primary
                          .withValues(alpha: .11))),
              Padding(
                padding: const EdgeInsets.all(22),
                child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Pill(
                          label: '2026 формат', icon: Icons.verified_rounded),
                      const SizedBox(height: 13),
                      Text('ҰБТ симуляциясы',
                          style: Theme.of(context)
                              .textTheme
                              .headlineSmall
                              ?.copyWith(fontWeight: FontWeight.w900)),
                      const SizedBox(height: 5),
                      Text('Нақты емтихан ырғағын сезініңіз',
                          style: TextStyle(
                              color: Theme.of(context)
                                  .colorScheme
                                  .onSurfaceVariant)),
                    ]),
              ),
            ]),
          ),
          const SizedBox(height: 18),
          Row(children: [
            Expanded(
                child: _Metric(value: '120', label: strings.t('questions'))),
            const SizedBox(width: 10),
            Expanded(child: _Metric(value: '240', label: strings.t('minutes'))),
            const SizedBox(width: 10),
            Expanded(
                child: _Metric(value: '140', label: strings.t('maxScore'))),
          ]),
          const SizedBox(height: 22),
          Text('Пәндер',
              style: Theme.of(context)
                  .textTheme
                  .titleLarge
                  ?.copyWith(fontWeight: FontWeight.w900)),
          const SizedBox(height: 10),
          SurfaceCard(
              child: Column(children: [
            for (var i = 0; i < examSubjects.length; i++) ...[
              Row(children: [
                Expanded(
                    child: Text(examSubjects[i].label(language.name),
                        style: const TextStyle(fontWeight: FontWeight.w700))),
                Text('${examSubjects[i].examCount}',
                    style: const TextStyle(fontWeight: FontWeight.w900)),
              ]),
              if (i != examSubjects.length - 1)
                const Padding(
                    padding: EdgeInsets.symmetric(vertical: 10),
                    child: Divider(height: 1)),
            ],
          ])),
          if (_error != null) ...[
            const SizedBox(height: 14),
            Text(_error!,
                style: TextStyle(color: Theme.of(context).colorScheme.error)),
          ],
          const SizedBox(height: 22),
          FilledButton(
            onPressed: _loading ? null : _start,
            child: _loading
                ? const SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(
                        strokeWidth: 2, color: Colors.white))
                : Text(strings.t('beginExam')),
          ),
          const SizedBox(height: 12),
          Text(
            language == AppLanguage.kk
                ? 'Белсенді тест құрылғыда сақталады. Қолданба жабылса, жалғастыра аласыз.'
                : 'Активный тест хранится на устройстве — его можно продолжить после перезапуска.',
            textAlign: TextAlign.center,
            style: TextStyle(
                color: Theme.of(context).colorScheme.onSurfaceVariant,
                fontSize: 12),
          ),
        ]),
      ),
    );
  }

  Future<void> _start() async {
    final active = await ref.read(activeExamProvider.future);
    if (active != null && mounted) {
      final replace = await showDialog<bool>(
            context: context,
            builder: (context) => AlertDialog(
              title: const Text('Белсенді тест бар'),
              content: const Text(
                  'Жаңа толық тест басталса, сақталған тест ауыстырылады.'),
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
      await ref.read(examControllerProvider.notifier).createFullExam();
      if (mounted) {
        Navigator.of(context).pushReplacement(
            MaterialPageRoute(builder: (_) => const ExamScreen()));
      }
    } catch (error) {
      setState(() => _error = 'Тестті құру мүмкін болмады: $error');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }
}

class _Metric extends StatelessWidget {
  const _Metric({required this.value, required this.label});
  final String value;
  final String label;
  @override
  Widget build(BuildContext context) => SurfaceCard(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 16),
        child: Column(children: [
          Text(value,
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w900,
                  color: Theme.of(context).colorScheme.primary)),
          const SizedBox(height: 3),
          Text(label,
              textAlign: TextAlign.center,
              maxLines: 2,
              style: TextStyle(
                  color: Theme.of(context).colorScheme.onSurfaceVariant,
                  fontSize: 11)),
        ]),
      );
}
