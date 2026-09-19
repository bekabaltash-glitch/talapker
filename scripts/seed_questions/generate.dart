import 'dart:convert';
import 'dart:io';

import 'additional_subjects_generator.dart';
import 'generator_core.dart';
import 'history_generator.dart';
import 'informatics_generator.dart';
import 'math_literacy_generator.dart';
import 'mathematics_generator.dart';
import 'reading_generator.dart';

void main() {
  Directory('assets/question_bank').createSync(recursive: true);
  final banks = <String, List<Map<String, Object?>>>{};

  for (final entry in targets.entries) {
    final questions = <Map<String, Object?>>[];
    for (var index = 0; index < entry.value; index++) {
      final n = index + 1;
      final type = questionTypeFor(entry.key, index);
      final difficulty = difficultyFor(index);
      final body = switch (entry.key) {
        'history' => generateHistory(n, difficulty),
        'reading' => generateReading(n, difficulty),
        'mathLiteracy' => generateMathLiteracy(n, difficulty),
        'mathematics' => generateMathematics(n, type, difficulty),
        'informatics' => generateInformatics(n, type, difficulty),
        _ => generateAdditionalSubject(entry.key, n, type, difficulty),
      };
      questions.add(
        assembleQuestion(
          subject: entry.key,
          index: index,
          type: type,
          difficulty: difficulty,
          body: body,
        ),
      );
    }
    validateBank(entry.key, questions, entry.value);
    writeBank(entry.key, questions);
    banks[entry.key] = questions;
    stdout.writeln(
      '${entry.key}: ${questions.length} verified inactive drafts',
    );
  }

  final fixtureDirectory = Directory('test/fixtures')
    ..createSync(recursive: true);
  for (var variant = 1; variant <= 3; variant++) {
    final exam = buildExam(banks, variant);
    validateExam(exam);
    File('${fixtureDirectory.path}/mock_exam_$variant.json').writeAsStringSync(
      const JsonEncoder.withIndent('  ').convert(exam),
    );
  }
  stdout.writeln(
    'Total: ${targets.values.reduce((a, b) => a + b)} verified drafts; '
    '3 complete 120-question fixtures validated.',
  );
}
