import 'dart:convert';
import 'dart:io';
import 'dart:math';

const targets = <String, int>{
  'history': 500,
  'reading': 300,
  'mathLiteracy': 400,
  'mathematics': 1000,
  'informatics': 1000,
  'physics': 40,
  'chemistry': 40,
  'biology': 40,
  'geography': 40,
  'worldHistory': 40,
  'foreignLanguage': 40,
  'law': 40,
  'kazakhLanguage': 40,
  'russianLanguage': 40,
  'kazakhLiterature': 40,
  'russianLiterature': 40,
};

const subjectSources = <String, String>{
  'history':
      'https://new.testcenter.kz/wp-content/uploads/2025/10/22_%D2%9A%D0%B0%D0%B7%D0%B0%D2%9B%D1%81%D1%82%D0%B0%D0%BD-%D1%82%D0%B0%D1%80%D0%B8%D1%85%D1%8B.pdf',
  'reading':
      'https://new.testcenter.kz/wp-content/uploads/2025/10/00_%D0%9E%D2%9B%D1%83-%D1%81%D0%B0%D1%83%D0%B0%D1%82%D1%82%D1%8B%D0%BB%D1%8B%D2%93%D1%8B_%D0%BA%D0%B0%D0%B7.pdf',
  'mathLiteracy':
      'https://new.testcenter.kz/wp-content/uploads/2025/10/07_%D0%9C%D0%B0%D1%82%D0%B5%D0%BC%D0%B0%D1%82%D0%B8%D0%BA%D0%B0%D0%BB%D1%8B%D2%9B-%D1%81%D0%B0%D1%83%D0%B0%D1%82%D1%82%D1%8B%D0%BB%D1%8B%D2%9B.pdf',
  'mathematics':
      'https://new.testcenter.kz/wp-content/uploads/2025/10/09_%D0%9C%D0%B0%D1%82%D0%B5%D0%BC%D0%B0%D1%82%D0%B8%D0%BA%D0%B0_%D0%BA%D0%B0%D0%B7.pdf',
  'informatics':
      'https://new.testcenter.kz/wp-content/uploads/2025/10/28_%D0%98%D0%BD%D1%84%D0%BE%D1%80%D0%BC%D0%B0%D1%82%D0%B8%D0%BA%D0%B0_%D0%BA%D0%B0%D0%B7.pdf',
  'physics':
      'https://new.testcenter.kz/wp-content/uploads/2025/10/11_%D0%A4%D0%B8%D0%B7%D0%B8%D0%BA%D0%B0_%D0%BA%D0%B0%D0%B7.pdf',
  'chemistry':
      'https://new.testcenter.kz/wp-content/uploads/2025/11/13_%D0%A5%D0%B8%D0%BC%D0%B8%D1%8F_%D0%BA%D0%B0%D0%B7.pdf',
  'biology':
      'https://new.testcenter.kz/wp-content/uploads/2025/10/26_%D0%91%D0%B8%D0%BE%D0%BB%D0%BE%D0%B3%D0%B8%D1%8F_%D0%BA%D0%B0%D0%B7.pdf',
  'geography':
      'https://new.testcenter.kz/wp-content/uploads/2025/10/16_%D0%93%D0%B5%D0%BE%D0%B3%D1%80%D0%B0%D1%84%D0%B8%D1%8F_%D0%BA%D0%B0%D0%B7.pdf',
  'worldHistory':
      'https://new.testcenter.kz/wp-content/uploads/2025/10/20_%D0%94%D2%AF%D0%BD%D0%B8%D0%B5%D0%B6%D2%AF%D0%B7%D1%96-%D1%82%D0%B0%D1%80%D0%B8%D1%85%D1%8B.pdf',
  'foreignLanguage':
      'https://new.testcenter.kz/wp-content/uploads/2025/10/24_%D0%90%D0%BD%D0%B3%D0%BB%D0%B8%D0%B9%D1%81%D0%BA%D0%B8%D0%B9-%D1%8F%D0%B7%D1%8B%D0%BA_%D0%BA%D0%B0%D0%B7.pdf',
  'law':
      'https://new.testcenter.kz/wp-content/uploads/2025/10/18_%D2%9A%D2%B1%D2%9B%D1%8B%D2%9B-%D0%BD%D0%B5%D0%B3%D1%96%D0%B7%D0%B4%D0%B5%D1%80%D1%96.pdf',
  'kazakhLanguage':
      'https://new.testcenter.kz/wp-content/uploads/2025/10/01_%D2%9A%D0%B0%D0%B7%D0%B0%D2%9B-%D1%82%D1%96%D0%BB%D1%96_%D0%BA%D0%B0%D0%B7.pdf',
  'russianLanguage':
      'https://new.testcenter.kz/wp-content/uploads/2025/10/06_%D0%A0%D1%83%D1%81%D1%81%D0%BA%D0%B8%D0%B9-%D1%8F%D0%B7%D1%8B%D0%BA-%D1%81-%D0%BD%D0%B5%D1%80%D1%83%D1%81%D1%81%D0%BA%D0%B8%D0%BC-%D1%8F%D0%B7%D1%8B%D0%BA%D0%BE%D0%BC-%D0%BE%D0%B1%D1%83%D1%87%D0%B5%D0%BD%D0%B8%D1%8F.pdf',
  'kazakhLiterature':
      'https://testcenter.kz/wp-content/uploads/2026/04/30_%D2%9A%D0%B0%D0%B7%D0%B0%D2%9B-%D3%99%D0%B4%D0%B5%D0%B1%D0%B8%D0%B5%D1%82%D1%96.pdf',
  'russianLiterature':
      'https://new.testcenter.kz/wp-content/uploads/2025/10/03_%D0%A0%D1%83%D1%81%D1%81%D0%BA%D0%B0%D1%8F-%D0%BB%D0%B8%D1%82%D0%B5%D1%80%D0%B0%D1%82%D1%83%D1%80%D0%B0-%D1%81-%D0%BD%D0%B5%D1%80%D1%83%D1%81%D1%81%D0%BA%D0%B8%D0%BC-%D1%8F%D0%B7.-%D0%BE%D0%B1%D1%83%D1%87%D0%B5%D0%BD%D0%B8%D1%8F.pdf',
};

const mandatorySubjectNames = {'history', 'reading', 'mathLiteracy'};

class Choice {
  const Choice(this.text, {this.correct = false});
  final String text;
  final bool correct;
}

class QuestionBody {
  const QuestionBody({
    required this.topic,
    required this.subtopic,
    required this.text,
    required this.choices,
    required this.explanation,
    required this.objective,
    this.context,
    this.code,
    this.matches,
  });

  final String topic;
  final String subtopic;
  final String text;
  final List<Choice> choices;
  final String explanation;
  final String objective;
  final String? context;
  final String? code;
  final Map<String, String>? matches;
}

String difficultyFor(int index) => switch (index % 10) {
      < 5 => 'easy',
      < 8 => 'medium',
      _ => 'hard',
    };

String questionTypeFor(String subject, int index) {
  if (mandatorySubjectNames.contains(subject)) {
    return 'singleChoice';
  }
  return switch (index % 40) {
    < 25 => 'singleChoice',
    < 30 => 'contextSingle',
    < 35 => 'multipleChoice',
    _ => 'matching',
  };
}

Map<String, Object?> assembleQuestion({
  required String subject,
  required int index,
  required String type,
  required String difficulty,
  required QuestionBody body,
}) {
  if (body.choices.length != 5) {
    throw StateError('$subject/${index + 1}: exactly five choices required');
  }
  final serial = index + 1;
  final seed = serial * 104729 +
      subject.codeUnits.fold<int>(0, (sum, value) => sum + value * 31);
  final shuffled = [...body.choices]..shuffle(Random(seed));
  final options = <Map<String, String>>[];
  final answers = <String>[];
  final verifiedTexts = <String>[];
  for (var i = 0; i < shuffled.length; i++) {
    final id = String.fromCharCode(65 + i);
    options.add({'id': id, 'text': shuffled[i].text});
    if (shuffled[i].correct) {
      answers.add(id);
      verifiedTexts.add(shuffled[i].text);
    }
  }

  return <String, Object?>{
    'id': '${subject}_kk_${serial.toString().padLeft(4, '0')}',
    'subject': subject,
    'topic': body.topic,
    'subtopic': body.subtopic,
    'language': 'kk',
    'type': type,
    'difficulty': difficulty,
    'text': body.text,
    if (body.context != null) 'context': body.context,
    if (body.code != null) 'code': body.code,
    'options': options,
    'correctAnswers': answers,
    if (body.matches != null) 'matches': body.matches,
    'explanation': body.explanation,
    'sourceSpecification': subjectSources[subject],
    'curriculumObjective': body.objective,
    'points': type == 'multipleChoice' || type == 'matching' ? 2 : 1,
    'createdAt': '2026-09-19T00:00:00.000Z',
    'version': 2,
    'status': 'needs_review',
    'isActive': false,
    'generator': {
      'name': 'talapker-verified-parametric-v2',
      'seed': serial,
      'verifiedAnswerTexts': verifiedTexts,
    },
  };
}

List<Choice> singleChoices(String correct, Iterable<String> distractors) {
  final unique = <String>{correct};
  final values = <Choice>[Choice(correct, correct: true)];
  for (final distractor in distractors) {
    if (unique.add(distractor)) values.add(Choice(distractor));
  }
  if (values.length != 5) {
    throw StateError(
        'Single-choice item must have 1 answer and 4 unique distractors: $correct');
  }
  return values;
}

List<Choice> multipleChoices({
  required Iterable<String> correct,
  required Iterable<String> distractors,
}) {
  final unique = <String>{};
  final values = <Choice>[];
  for (final value in correct) {
    if (unique.add(value)) values.add(Choice(value, correct: true));
  }
  for (final value in distractors) {
    if (unique.add(value)) values.add(Choice(value));
  }
  if (values.length != 5 || values.where((item) => item.correct).length < 2) {
    throw StateError(
        'Multi-choice item must have 5 unique choices and at least 2 answers');
  }
  return values;
}

List<Choice> integerChoices(int correct, {int step = 1}) {
  final raw = <int>[
    correct,
    correct - step,
    correct + step,
    correct + 2 * step,
    correct - 2 * step,
  ];
  if (raw.toSet().length != 5) throw StateError('Invalid integer choices');
  return singleChoices('$correct', raw.skip(1).map((value) => '$value'));
}

List<Choice> decimalChoices(double correct, {double step = 0.5}) {
  String f(double value) => value == value.roundToDouble()
      ? '${value.round()}'
      : value.toStringAsFixed(1).replaceAll('.', ',');
  return singleChoices(f(correct), [
    f(correct - step),
    f(correct + step),
    f(correct + 2 * step),
    f(correct - 2 * step),
  ]);
}

void writeBank(String subject, List<Map<String, Object?>> bank) {
  final fileName = subject == 'mathLiteracy'
      ? 'math_literacy_kz.json'
      : '${subject}_kz.json';
  File('assets/question_bank/$fileName').writeAsStringSync(
    const JsonEncoder.withIndent('  ').convert(bank),
  );
}

void validateBank(
  String subject,
  List<Map<String, Object?>> bank,
  int expected,
) {
  if (bank.length != expected) {
    throw StateError('$subject count: ${bank.length}, expected $expected');
  }
  final ids = <String>{};
  final exactFingerprints = <String>{};
  final structural = <String>{};
  final topics = <String>{};
  final difficultyCounts = <String, int>{};
  final typeCounts = <String, int>{};

  for (final question in bank) {
    final id = question['id']! as String;
    if (!ids.add(id)) throw StateError('Duplicate id $id');
    final text = question['text']! as String;
    final context = (question['context'] ?? '') as String;
    final code = (question['code'] ?? '') as String;
    final options = (question['options']! as List)
        .map((item) => Map<String, String>.from(item as Map))
        .toList();
    final exact = normalize(
      '$text $context $code ${options.map((item) => item['text']).join(' ')}',
    );
    if (!exactFingerprints.add(exact)) {
      throw StateError('Exact duplicate content and options: $id');
    }
    structural.add(structuralFingerprint('$text $context $code'));
    topics.add(question['topic']! as String);
    final difficulty = question['difficulty']! as String;
    difficultyCounts[difficulty] = (difficultyCounts[difficulty] ?? 0) + 1;
    final type = question['type']! as String;
    typeCounts[type] = (typeCounts[type] ?? 0) + 1;

    if (options.length != 5) throw StateError('$id: five options required');
    final normalizedOptions =
        options.map((item) => item['text']!.trim().toLowerCase());
    if (normalizedOptions.toSet().length != options.length) {
      throw StateError('$id: duplicate option text');
    }
    final optionIds = options.map((item) => item['id']!).toSet();
    final answers = (question['correctAnswers']! as List).cast<String>();
    if (answers.isEmpty || !answers.every(optionIds.contains)) {
      throw StateError('$id: invalid answer ids');
    }
    final expectedAnswers =
        type == 'multipleChoice' || type == 'matching' ? 2 : 1;
    if (answers.length != expectedAnswers) {
      throw StateError('$id: $type requires $expectedAnswers correct answers');
    }
    if (type == 'contextSingle' && context.trim().length < 80) {
      throw StateError('$id: context is too short');
    }
    if (type == 'matching') {
      final matches = question['matches'];
      if (matches is! Map || matches.length != 2) {
        throw StateError('$id: matching metadata is incomplete');
      }
    }
    final explanation = question['explanation']! as String;
    if (explanation.length < 35) throw StateError('$id: weak explanation');
    if ((question['curriculumObjective']! as String).length < 12) {
      throw StateError('$id: missing curriculum objective');
    }
    if (question['status'] != 'needs_review' || question['isActive'] != false) {
      throw StateError(
          '$id: generated content must stay inactive until review');
    }
    final generator = Map<String, Object?>.from(question['generator']! as Map);
    final verified = (generator['verifiedAnswerTexts']! as List).cast<String>();
    final actualTexts = options
        .where((option) => answers.contains(option['id']))
        .map((option) => option['text']!)
        .toSet();
    if (actualTexts.length != verified.toSet().length ||
        !actualTexts.containsAll(verified)) {
      throw StateError('$id: answer verification mismatch');
    }
  }

  final expectedDifficulties = {
    'easy': expected * 5 ~/ 10,
    'medium': expected * 3 ~/ 10,
    'hard': expected * 2 ~/ 10,
  };
  for (final entry in expectedDifficulties.entries) {
    if (difficultyCounts[entry.key] != entry.value) {
      throw StateError(
          '$subject ${entry.key}: ${difficultyCounts[entry.key]}, expected ${entry.value}');
    }
  }

  if (!mandatorySubjectNames.contains(subject)) {
    final factor = expected ~/ 40;
    final expectedTypes = {
      'singleChoice': 25 * factor,
      'contextSingle': 5 * factor,
      'multipleChoice': 5 * factor,
      'matching': 5 * factor,
    };
    for (final entry in expectedTypes.entries) {
      if (typeCounts[entry.key] != entry.value) {
        throw StateError('$subject ${entry.key}: ${typeCounts[entry.key]}');
      }
    }
  }

  final minimumTopics = switch (subject) {
    'history' => 6,
    'reading' => 3,
    'mathLiteracy' => 4,
    'mathematics' => 10,
    'informatics' => 6,
    _ => 4,
  };
  final minimumStructures = switch (subject) {
    'history' => 40,
    'reading' => 25,
    'mathLiteracy' => 12,
    'mathematics' => 24,
    'informatics' => 24,
    _ => 8,
  };
  if (topics.length < minimumTopics) {
    throw StateError('$subject only covers ${topics.length} topics');
  }
  if (structural.length < minimumStructures) {
    throw StateError(
        '$subject only has ${structural.length} structural templates');
  }
}

String normalize(String value) => value
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replaceAll(RegExp(r'[^a-zа-яәіңғүұқөһ0-9]+', unicode: true), ' ')
    .replaceAll(RegExp(r'\s+'), ' ')
    .trim();

String structuralFingerprint(String value) => normalize(value)
    .replaceAll(RegExp(r'\b\d+\b'), '#')
    .replaceAll(RegExp(r'\s+'), ' ')
    .trim();

List<Map<String, Object?>> buildExam(
  Map<String, List<Map<String, Object?>>> banks,
  int variant,
) {
  final random = Random(variant);
  const counts = {
    'history': 20,
    'reading': 10,
    'mathLiteracy': 10,
    'mathematics': 40,
    'informatics': 40,
  };
  final exam = <Map<String, Object?>>[];
  for (final entry in counts.entries) {
    final pool = [...banks[entry.key]!]..shuffle(random);
    if (entry.key == 'mathematics' || entry.key == 'informatics') {
      for (final requirement in const {
        'singleChoice': 25,
        'contextSingle': 5,
        'multipleChoice': 5,
        'matching': 5,
      }.entries) {
        exam.addAll(
          pool
              .where((question) => question['type'] == requirement.key)
              .take(requirement.value),
        );
      }
    } else {
      exam.addAll(pool.take(entry.value));
    }
  }
  return exam;
}

void validateExam(List<Map<String, Object?>> exam) {
  if (exam.length != 120) throw StateError('Exam must contain 120 questions');
  final points =
      exam.fold<int>(0, (sum, item) => sum + (item['points']! as int));
  if (points != 140) {
    throw StateError('Exam must total 140 points, got $points');
  }
  for (final entry in const {
    'history': 20,
    'reading': 10,
    'mathLiteracy': 10,
    'mathematics': 40,
    'informatics': 40,
  }.entries) {
    final actual = exam.where((item) => item['subject'] == entry.key).length;
    if (actual != entry.value) throw StateError('${entry.key}: $actual');
  }
}
