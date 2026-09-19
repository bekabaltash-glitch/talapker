enum Subject {
  history,
  reading,
  mathLiteracy,
  mathematics,
  informatics,
  physics,
  chemistry,
  biology,
  geography,
  worldHistory,
  foreignLanguage,
  law,
  kazakhLanguage,
  russianLanguage,
  kazakhLiterature,
  russianLiterature,
}

extension SubjectX on Subject {
  String label(String language) => switch ((this, language)) {
        (Subject.history, 'ru') => 'История Казахстана',
        (Subject.reading, 'ru') => 'Грамотность чтения',
        (Subject.mathLiteracy, 'ru') => 'Математическая грамотность',
        (Subject.mathematics, 'ru') => 'Математика',
        (Subject.informatics, 'ru') => 'Информатика',
        (Subject.physics, 'ru') => 'Физика',
        (Subject.chemistry, 'ru') => 'Химия',
        (Subject.biology, 'ru') => 'Биология',
        (Subject.geography, 'ru') => 'География',
        (Subject.worldHistory, 'ru') => 'Всемирная история',
        (Subject.foreignLanguage, 'ru') => 'Иностранный язык',
        (Subject.law, 'ru') => 'Основы права',
        (Subject.kazakhLanguage, 'ru') => 'Казахский язык',
        (Subject.russianLanguage, 'ru') => 'Русский язык',
        (Subject.kazakhLiterature, 'ru') => 'Казахская литература',
        (Subject.russianLiterature, 'ru') => 'Русская литература',
        (Subject.history, _) => 'Қазақстан тарихы',
        (Subject.reading, _) => 'Оқу сауаттылығы',
        (Subject.mathLiteracy, _) => 'Математикалық сауаттылық',
        (Subject.mathematics, _) => 'Математика',
        (Subject.informatics, _) => 'Информатика',
        (Subject.physics, _) => 'Физика',
        (Subject.chemistry, _) => 'Химия',
        (Subject.biology, _) => 'Биология',
        (Subject.geography, _) => 'География',
        (Subject.worldHistory, _) => 'Дүние жүзі тарихы',
        (Subject.foreignLanguage, _) => 'Шетел тілі',
        (Subject.law, _) => 'Құқық негіздері',
        (Subject.kazakhLanguage, _) => 'Қазақ тілі',
        (Subject.russianLanguage, _) => 'Орыс тілі',
        (Subject.kazakhLiterature, _) => 'Қазақ әдебиеті',
        (Subject.russianLiterature, _) => 'Орыс әдебиеті',
      };

  int get examCount => switch (this) {
        Subject.history => 20,
        Subject.reading || Subject.mathLiteracy => 10,
        _ => 40,
      };

  int get maxPoints => switch (this) {
        Subject.history => 20,
        Subject.reading || Subject.mathLiteracy => 10,
        _ => 50,
      };

  bool get isProfile => switch (this) {
        Subject.history || Subject.reading || Subject.mathLiteracy => false,
        _ => true,
      };
}

enum QuestionType {
  singleChoice,
  multipleChoice,
  contextSingle,
  contextMultiple,
  matching
}

enum Difficulty { easy, medium, hard }

enum ExamMode { full, quick, subject, daily }

class QuestionOption {
  const QuestionOption({required this.id, required this.text});
  final String id;
  final String text;

  Map<String, dynamic> toJson() => {'id': id, 'text': text};
  factory QuestionOption.fromJson(Map<String, dynamic> json) =>
      QuestionOption(id: json['id'] as String, text: json['text'] as String);
}

class Question {
  const Question({
    required this.id,
    required this.subject,
    required this.topic,
    required this.subtopic,
    required this.language,
    required this.type,
    required this.difficulty,
    required this.text,
    required this.options,
    required this.correctAnswers,
    required this.explanation,
    required this.curriculumObjective,
    this.context,
    this.code,
    this.points = 1,
    this.version = 1,
  });

  final String id;
  final Subject subject;
  final String topic;
  final String subtopic;
  final String language;
  final QuestionType type;
  final Difficulty difficulty;
  final String text;
  final String? context;
  final String? code;
  final List<QuestionOption> options;
  final Set<String> correctAnswers;
  final String explanation;
  final String curriculumObjective;
  final int points;
  final int version;

  String get displayText => text
      .replaceFirst(RegExp(r'^№\d+\.\s*'), '')
      .replaceFirst(RegExp(r'\s+№\d+$'), '');

  bool isCorrect(Set<String> answer) =>
      answer.length == correctAnswers.length &&
      answer.containsAll(correctAnswers);

  Map<String, dynamic> toJson({bool includeAnswer = true}) => {
        'id': id,
        'subject': subject.name,
        'topic': topic,
        'subtopic': subtopic,
        'language': language,
        'type': type.name,
        'difficulty': difficulty.name,
        'text': text,
        if (context != null) 'context': context,
        if (code != null) 'code': code,
        'options': options.map((e) => e.toJson()).toList(),
        if (includeAnswer) 'correctAnswers': correctAnswers.toList(),
        if (includeAnswer) 'explanation': explanation,
        'curriculumObjective': curriculumObjective,
        'points': points,
        'version': version,
      };

  factory Question.fromJson(Map<String, dynamic> json) => Question(
        id: json['id'] as String,
        subject: Subject.values.byName(json['subject'] as String),
        topic: json['topic'] as String,
        subtopic: (json['subtopic'] ?? '') as String,
        language: (json['language'] ?? 'kk') as String,
        type: QuestionType.values.byName(json['type'] as String),
        difficulty: Difficulty.values.byName(json['difficulty'] as String),
        text: json['text'] as String,
        context: json['context'] as String?,
        code: json['code'] as String?,
        options: (json['options'] as List<dynamic>)
            .map((e) =>
                QuestionOption.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        correctAnswers: Set<String>.from(
            json['correctAnswers'] as List<dynamic>? ?? const []),
        explanation: (json['explanation'] ?? '') as String,
        curriculumObjective: (json['curriculumObjective'] ?? '') as String,
        points: (json['points'] ?? 1) as int,
        version: (json['version'] ?? 1) as int,
      );
}

class ExamSession {
  const ExamSession({
    required this.id,
    required this.questions,
    required this.startedAt,
    required this.endsAt,
    this.answers = const {},
    this.flagged = const {},
    this.currentIndex = 0,
    this.mode = ExamMode.full,
  });
  final String id;
  final List<Question> questions;
  final DateTime startedAt;
  final DateTime endsAt;
  final Map<String, Set<String>> answers;
  final Set<String> flagged;
  final int currentIndex;
  final ExamMode mode;

  ExamSession copyWith({
    Map<String, Set<String>>? answers,
    Set<String>? flagged,
    int? currentIndex,
  }) =>
      ExamSession(
        id: id,
        questions: questions,
        startedAt: startedAt,
        endsAt: endsAt,
        answers: answers ?? this.answers,
        flagged: flagged ?? this.flagged,
        currentIndex: currentIndex ?? this.currentIndex,
        mode: mode,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'questions': questions.map((e) => e.toJson()).toList(),
        'startedAt': startedAt.toIso8601String(),
        'endsAt': endsAt.toIso8601String(),
        'answers': answers.map((key, value) => MapEntry(key, value.toList())),
        'flagged': flagged.toList(),
        'currentIndex': currentIndex,
        'mode': mode.name,
      };

  factory ExamSession.fromJson(Map<String, dynamic> json) => ExamSession(
        id: json['id'] as String,
        questions: (json['questions'] as List<dynamic>)
            .map((e) => Question.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        startedAt: DateTime.parse(json['startedAt'] as String),
        endsAt: DateTime.parse(json['endsAt'] as String),
        answers: (json['answers'] as Map<String, dynamic>).map(
          (key, value) =>
              MapEntry(key, Set<String>.from(value as List<dynamic>)),
        ),
        flagged: Set<String>.from(json['flagged'] as List<dynamic>),
        currentIndex: json['currentIndex'] as int,
        mode: ExamMode.values.byName((json['mode'] ?? 'full') as String),
      );
}

class ExamResult {
  const ExamResult({
    required this.score,
    required this.maxScore,
    required this.correct,
    required this.incorrect,
    required this.unanswered,
    required this.bySubject,
  });
  final int score;
  final int maxScore;
  final int correct;
  final int incorrect;
  final int unanswered;
  final Map<Subject, int> bySubject;
  double get percentage => maxScore == 0 ? 0 : score / maxScore;
}
