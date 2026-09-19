import 'dart:convert';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/services.dart';

import '../models/exam_models.dart';

abstract interface class QuestionRepository {
  Future<List<Question>> loadApprovedQuestions({
    String language = 'kk',
    List<Subject>? subjects,
  });
}

class FirebaseQuestionRepository implements QuestionRepository {
  FirebaseQuestionRepository({FirebaseFirestore? firestore})
      : _firestore = firestore ?? FirebaseFirestore.instance;
  final FirebaseFirestore _firestore;

  @override
  Future<List<Question>> loadApprovedQuestions({
    String language = 'kk',
    List<Subject>? subjects,
  }) async {
    final requested = subjects ?? Subject.values;
    final snapshots = await Future.wait(
      requested.map(
        (subject) => _firestore
            .collection('questions')
            .where('status', isEqualTo: 'approved')
            .where('isActive', isEqualTo: true)
            .where('language', isEqualTo: language)
            .where('subject', isEqualTo: subject.name)
            .limit(subject.isProfile ? 120 : 60)
            .get(),
      ),
    );
    return [
      for (final snapshot in snapshots)
        ...snapshot.docs.map((doc) => Question.fromJson(doc.data())),
    ];
  }
}

/// Loads the locally bundled, automatically validated draft bank.
///
/// This repository is used only by the offline demo. Production Firebase
/// continues to expose exclusively human-approved and active questions.
class AssetQuestionRepository implements QuestionRepository {
  AssetQuestionRepository({AssetBundle? bundle})
      : _bundle = bundle ?? rootBundle;

  final AssetBundle _bundle;
  final Map<Subject, List<Question>> _cache = {};

  static const _assetNames = <Subject, String>{
    Subject.history: 'history_kz.json',
    Subject.reading: 'reading_kz.json',
    Subject.mathLiteracy: 'math_literacy_kz.json',
    Subject.mathematics: 'mathematics_kz.json',
    Subject.informatics: 'informatics_kz.json',
    Subject.physics: 'physics_kz.json',
    Subject.chemistry: 'chemistry_kz.json',
    Subject.biology: 'biology_kz.json',
    Subject.geography: 'geography_kz.json',
    Subject.worldHistory: 'worldHistory_kz.json',
    Subject.foreignLanguage: 'foreignLanguage_kz.json',
    Subject.law: 'law_kz.json',
    Subject.kazakhLanguage: 'kazakhLanguage_kz.json',
    Subject.russianLanguage: 'russianLanguage_kz.json',
    Subject.kazakhLiterature: 'kazakhLiterature_kz.json',
    Subject.russianLiterature: 'russianLiterature_kz.json',
  };

  @override
  Future<List<Question>> loadApprovedQuestions({
    String language = 'kk',
    List<Subject>? subjects,
  }) async {
    if (language == 'ru') {
      return DemoQuestionRepository().loadApprovedQuestions(
        language: language,
        subjects: subjects,
      );
    }
    final requested = subjects ?? Subject.values;
    final groups = await Future.wait(requested.map(_loadSubject));
    return [for (final group in groups) ...group];
  }

  Future<List<Question>> _loadSubject(Subject subject) async {
    final cached = _cache[subject];
    if (cached != null) return cached;
    final assetName = _assetNames[subject];
    if (assetName == null) return const [];
    final source = await _bundle.loadString('assets/question_bank/$assetName');
    final decoded = jsonDecode(source) as List<dynamic>;
    final questions = List<Question>.unmodifiable(
      decoded.map(
        (item) => Question.fromJson(Map<String, dynamic>.from(item as Map)),
      ),
    );
    _cache[subject] = questions;
    return questions;
  }
}

class DemoQuestionRepository implements QuestionRepository {
  @override
  Future<List<Question>> loadApprovedQuestions({
    String language = 'kk',
    List<Subject>? subjects,
  }) async {
    final requested = subjects ?? Subject.values;
    final questions = <Question>[];
    for (final subject in requested) {
      final count = subject.examCount;
      for (var i = 0; i < count; i++) {
        questions.add(_question(subject, i, language));
      }
    }
    return questions;
  }

  Question _question(Subject subject, int index, String language) {
    final n = index + 1;
    final isProfile = subject.isProfile;
    final type = !isProfile
        ? QuestionType.singleChoice
        : index < 25
            ? QuestionType.singleChoice
            : index < 30
                ? QuestionType.contextSingle
                : index < 35
                    ? QuestionType.multipleChoice
                    : QuestionType.matching;
    final difficulty = index % 10 < 5
        ? Difficulty.easy
        : index % 10 < 8
            ? Difficulty.medium
            : Difficulty.hard;
    final content = _content(subject, n, language, type);
    return Question(
      id: '${subject.name}_${language}_$n',
      subject: subject,
      topic: content.topic,
      subtopic: content.subtopic,
      language: language,
      type: type,
      difficulty: difficulty,
      text: content.text,
      context: content.context ??
          (type == QuestionType.contextSingle
              ? (language == 'ru'
                  ? 'Изучите условие и выберите обоснованный ответ.'
                  : 'Шартты мұқият оқып, негізделген жауапты таңдаңыз.')
              : null),
      code: content.code,
      options: content.options,
      correctAnswers:
          type == QuestionType.multipleChoice || type == QuestionType.matching
              ? {content.correct, content.secondCorrect ?? content.correct}
              : {content.correct},
      explanation: content.explanation,
      curriculumObjective: content.objective,
      points:
          type == QuestionType.multipleChoice || type == QuestionType.matching
              ? 2
              : 1,
    );
  }

  _DemoContent _content(
    Subject subject,
    int n,
    String language,
    QuestionType type,
  ) {
    final kk = language != 'ru';
    final isMulti =
        type == QuestionType.multipleChoice || type == QuestionType.matching;
    switch (subject) {
      case Subject.mathematics:
        final a = (n % 7) + 2;
        final b = (n % 5) + 1;
        final answer = a + b;
        if (isMulti) {
          return _DemoContent(
            topic: 'equations',
            subtopic: 'linear_equations',
            text: kk
                ? 'x − $b = $a теңдеуі үшін екі дұрыс тұжырымды таңдаңыз.'
                : 'Для уравнения x − $b = $a выберите два верных утверждения.',
            options: [
              QuestionOption(id: 'A', text: 'x = ${answer - 1}'),
              QuestionOption(id: 'B', text: 'x = $answer'),
              QuestionOption(id: 'C', text: 'x = ${answer + 1}'),
              QuestionOption(id: 'D', text: '$answer − $b = $a'),
              QuestionOption(id: 'E', text: '$answer + $b = $a'),
            ],
            correct: 'B',
            secondCorrect: 'D',
            explanation: kk
                ? 'x = $a + $b = $answer. Тексеру: $answer − $b = $a, сондықтан B және D дұрыс.'
                : 'x = $a + $b = $answer. Проверка: $answer − $b = $a, поэтому верны B и D.',
            objective: 'Сызықтық теңдеулерді шешу және тексеру',
          );
        }
        return _DemoContent(
          topic: 'equations',
          subtopic: 'linear_equations',
          text: kk
              ? '№$n. x − $b = $a болса, x мәнін табыңыз.'
              : '№$n. Найдите x, если x − $b = $a.',
          options: _numberOptions(answer),
          correct: 'B',
          secondCorrect: 'D',
          explanation: kk
              ? 'Теңдіктің екі жағына да $b санын қосамыз: x = $a + $b = $answer.'
              : 'Прибавим $b к обеим частям: x = $a + $b = $answer.',
          objective: 'Сызықтық теңдеулерді шешу',
        );
      case Subject.informatics:
        final value = n + 2;
        final output = value * value;
        if (isMulti) {
          return _DemoContent(
            topic: 'python',
            subtopic: 'expressions',
            text: kk
                ? 'Код бойынша екі дұрыс тұжырымды таңдаңыз.'
                : 'Выберите два верных утверждения о результате кода.',
            code: 'x = $value\nprint(x ** 2)',
            options: [
              QuestionOption(
                  id: 'A',
                  text: kk
                      ? 'Экранға ${value * 2} шығады'
                      : 'На экран выводится ${value * 2}'),
              QuestionOption(
                  id: 'B',
                  text: kk
                      ? 'Экранға $output шығады'
                      : 'На экран выводится $output'),
              QuestionOption(
                  id: 'C',
                  text: kk
                      ? 'Код синтаксистік қате береді'
                      : 'Код выдаёт синтаксическую ошибку'),
              QuestionOption(
                  id: 'D',
                  text: kk
                      ? '** операторы $value санын квадраттайды'
                      : 'Оператор ** возводит $value в квадрат'),
              QuestionOption(
                  id: 'E',
                  text: kk
                      ? 'x айнымалысының мәні өзгеріп кетеді'
                      : 'Значение переменной x изменяется'),
            ],
            correct: 'B',
            secondCorrect: 'D',
            explanation: kk
                ? '** — дәрежеге шығару операторы. $value² = $output, сондықтан B және D дұрыс.'
                : '** — оператор возведения в степень. $value² = $output, поэтому верны B и D.',
            objective: 'Python өрнектерінің нәтижесін анықтау',
          );
        }
        return _DemoContent(
          topic: 'python',
          subtopic: 'expressions',
          text: kk
              ? '№$n. Код орындалғанда экранға не шығады?'
              : '№$n. Что выведет код?',
          code: 'x = $value\nprint(x ** 2)',
          options: [
            QuestionOption(id: 'A', text: '${value * 2}'),
            QuestionOption(id: 'B', text: '${value * value}'),
            QuestionOption(id: 'C', text: '${value + 2}'),
            const QuestionOption(id: 'D', text: 'Қате / Ошибка'),
            QuestionOption(id: 'E', text: '$value'),
          ],
          correct: 'B',
          secondCorrect: 'D',
          explanation: kk
              ? '** операторы санды дәрежеге шығарады: $value² = ${value * value}.'
              : 'Оператор ** возводит число в степень: $value² = ${value * value}.',
          objective: 'Python өрнектерінің нәтижесін анықтау',
        );
      case Subject.mathLiteracy:
        final price = 1000 + n * 100;
        return _DemoContent(
          topic: 'percentages',
          subtopic: 'daily_math',
          text: kk
              ? '№$n. $price теңгелік тауарға 10% жеңілдік берілді. Жаңа бағасы қанша?'
              : '№$n. На товар ценой $price тенге дали скидку 10%. Какова новая цена?',
          options: _numberOptions((price * .9).round()),
          correct: 'B',
          explanation: kk
              ? 'Жеңілдік: $price × 0,10 = ${price ~/ 10}. Жаңа баға: ${price * 9 ~/ 10} теңге.'
              : 'Скидка: $price × 0,10 = ${price ~/ 10}. Новая цена: ${price * 9 ~/ 10} тенге.',
          objective: 'Пайызды өмірлік жағдайда қолдану',
        );
      case Subject.history:
        return _historyContent(n, kk);
      case Subject.reading:
        return _readingContent(n, kk);
      default:
        return _generalProfileContent(subject, n, kk, isMulti: isMulti);
    }
  }

  _DemoContent _historyContent(int n, bool kk) {
    final item = _historyItems[(n - 1) % _historyItems.length];
    final options = kk ? item.optionsKk : item.optionsRu;
    return _DemoContent(
      topic: item.topic,
      subtopic: item.subtopic,
      text: '№$n. ${kk ? item.questionKk : item.questionRu}',
      options: [
        for (var i = 0; i < options.length; i++)
          QuestionOption(id: String.fromCharCode(65 + i), text: options[i]),
      ],
      correct: item.correct,
      explanation: kk ? item.explanationKk : item.explanationRu,
      objective: kk
          ? 'Қазақстан тарихындағы негізгі оқиғаларды білу'
          : 'Знать ключевые события истории Казахстана',
    );
  }

  _DemoContent _readingContent(int n, bool kk) {
    if (!kk) {
      return _DemoContent(
        topic: 'text_analysis',
        subtopic: 'main_idea',
        text: '№$n. Как надёжнее всего определить главную мысль текста?',
        options: const [
          QuestionOption(id: 'A', text: 'Прочитать только первое предложение'),
          QuestionOption(
              id: 'B', text: 'Связать аргументы автора со всем содержанием'),
          QuestionOption(id: 'C', text: 'Найти самое длинное слово'),
          QuestionOption(id: 'D', text: 'Посчитать предложения'),
          QuestionOption(id: 'E', text: 'Посчитать знаки препинания'),
        ],
        correct: 'B',
        explanation:
            'Главная мысль объединяет все части текста и аргументы автора.',
        objective: 'Определять главную мысль текста',
      );
    }
    final item = _readingItems[(n - 1) % _readingItems.length];
    return _DemoContent(
      topic: item.topic,
      subtopic: item.subtopic,
      text: '№$n. ${item.question}',
      context: item.context,
      options: [
        for (var i = 0; i < item.options.length; i++)
          QuestionOption(
              id: String.fromCharCode(65 + i), text: item.options[i]),
      ],
      correct: item.correct,
      explanation: item.explanation,
      objective: 'Мәтіндегі ақпаратты түсіну және талдау',
    );
  }

  _DemoContent _generalProfileContent(
    Subject subject,
    int n,
    bool kk, {
    required bool isMulti,
  }) {
    final subjectName = subject.label(kk ? 'kk' : 'ru');
    final data = switch (subject) {
      Subject.physics => (
          'mechanics',
          'SI',
          'Күштің SI жүйесіндегі өлшем бірлігі қайсы?',
          'Ньютон',
          'Ньютон — күштің SI жүйесіндегі өлшем бірлігі.'
        ),
      Subject.chemistry => (
          'atomic_structure',
          'elements',
          'Сутектің химиялық таңбасын көрсетіңіз.',
          'H',
          'Сутек элементінің халықаралық химиялық таңбасы — H.'
        ),
      Subject.biology => (
          'cell_biology',
          'organelles',
          'Жасушада тұқымқуалаушылық ақпаратты сақтайтын құрылым қайсы?',
          'Ядро',
          'Эукариот жасушасында ДНҚ-ның негізгі бөлігі ядрода сақталады.'
        ),
      Subject.geography => (
          'physical_geography',
          'continents',
          'Жер шарындағы ең үлкен материк қайсы?',
          'Еуразия',
          'Еуразия — ауданы бойынша Жердегі ең үлкен материк.'
        ),
      Subject.worldHistory => (
          'modern_history',
          'industrialization',
          'Өнеркәсіптік төңкеріс алғаш басталған елді көрсетіңіз.',
          'Ұлыбритания',
          'Өнеркәсіптік төңкеріс XVIII ғасырда алғаш Ұлыбританияда басталды.'
        ),
      Subject.foreignLanguage => (
          'language_use',
          'grammar',
          'Choose the grammatically correct sentence.',
          'She studies every day.',
          'The third-person singular subject “she” takes the verb form “studies”.'
        ),
      Subject.law => (
          'constitutional_law',
          'principles',
          'Қазақстан Республикасының негізгі заңы қалай аталады?',
          'Конституция',
          'Конституция — мемлекеттің жоғары заңдық күші бар негізгі заңы.'
        ),
      Subject.kazakhLanguage => (
          'grammar',
          'word_classes',
          'Заттың атын білдіретін сөз табын көрсетіңіз.',
          'Зат есім',
          'Зат есім заттың, құбылыстың және ұғымның атауын білдіреді.'
        ),
      Subject.russianLanguage => (
          'grammar',
          'word_classes',
          'Укажите часть речи, которая обозначает предмет.',
          'Имя существительное',
          'Имя существительное обозначает предмет и отвечает на вопросы «кто?» или «что?».'
        ),
      Subject.kazakhLiterature => (
          'literary_history',
          'authors',
          '«Абай жолы» роман-эпопеясының авторын көрсетіңіз.',
          'Мұхтар Әуезов',
          '«Абай жолы» роман-эпопеясын Мұхтар Әуезов жазған.'
        ),
      Subject.russianLiterature => (
          'literary_history',
          'authors',
          'Кто является автором романа «Война и мир»?',
          'Лев Толстой',
          'Роман «Война и мир» написал Лев Николаевич Толстой.'
        ),
      _ => (
          'general',
          'general',
          '$subjectName бойынша дұрыс тұжырымды таңдаңыз.',
          subjectName,
          'Жауап пәннің негізгі ұғымына сәйкес келеді.'
        ),
    };
    final correct = data.$4;
    return _DemoContent(
      topic: data.$1,
      subtopic: data.$2,
      text: isMulti
          ? '${data.$3} ${kk ? 'Негізгі жауап пен оны толықтыратын дұрыс тұжырымды таңдаңыз.' : 'Выберите основной ответ и дополняющее его верное утверждение.'} №$n'
          : '${data.$3} №$n',
      options: [
        const QuestionOption(id: 'A', text: 'Бірінші қате нұсқа'),
        QuestionOption(id: 'B', text: correct),
        const QuestionOption(id: 'C', text: 'Екінші қате нұсқа'),
        QuestionOption(id: 'D', text: '$correct туралы толық дұрыс тұжырым'),
        const QuestionOption(id: 'E', text: 'Үшінші қате нұсқа'),
      ],
      correct: 'B',
      secondCorrect: 'D',
      explanation: data.$5,
      objective: '$subjectName пәнінің негізгі ұғымдарын қолдану',
    );
  }

  List<QuestionOption> _numberOptions(int answer) => [
        QuestionOption(id: 'A', text: '${answer - 2}'),
        QuestionOption(id: 'B', text: '$answer'),
        QuestionOption(id: 'C', text: '${answer + 1}'),
        QuestionOption(id: 'D', text: '${answer + 2}'),
        QuestionOption(id: 'E', text: '${answer - 1}'),
      ];
}

const _readingItems = <_ReadingItem>[
  _ReadingItem(
    topic: 'education',
    subtopic: 'explicit_information',
    context:
        'Мектеп кітапханасында оқу апталығы өтті. Бірінші күні 45 оқушы келіп, барлығы 90 кітап таңдады. Кітапханашы оқушылардың қызығушылығы артқанын атап өтті.',
    question: 'Мәтінде нақты берілген ақпаратты табыңыз.',
    options: [
      'Апталық бір ай өтті',
      'Оқушылар 90 кітап таңдады',
      'Кітапхана жабылды',
      '45 мұғалім келді',
      'Барлық кітап сатылды'
    ],
    correct: 'B',
    explanation:
        'Мәтінде оқушылардың барлығы 90 кітап таңдағаны тікелей айтылған.',
  ),
  _ReadingItem(
    topic: 'environment',
    subtopic: 'main_idea',
    context:
        'Қоқысты бөлек жинау қайта өңдеуді жеңілдетеді. Қағаз, шыны және пластик жеке жиналса, табиғи ресурстар аз жұмсалады. Бұл әдет қоршаған ортаға түсетін салмақты төмендетеді.',
    question: 'Мәтіннің негізгі ойын анықтаңыз.',
    options: [
      'Шыны өндіру қымбат',
      'Қоқысты сұрыптау табиғатты қорғауға көмектеседі',
      'Қағаз тек мектепте қолданылады',
      'Пластикті жинау мүмкін емес',
      'Барлық қалдық бірдей өңделеді'
    ],
    correct: 'B',
    explanation:
        'Барлық сөйлем қоқысты бөлек жинаудың экологиялық пайдасын түсіндіреді.',
  ),
  _ReadingItem(
    topic: 'digital_literacy',
    subtopic: 'cause_effect',
    context:
        'Айша әр аккаунтына бөлек құпиясөз орнатып, екі факторлы қорғауды қосты. Осыдан кейін бөтен құрылғыдан кіру әрекеті жасалғанда, оған бірден ескерту келді.',
    question: 'Айшаға ескерту келуінің себебі неде?',
    options: [
      'Телефоны өшті',
      'Екі факторлы қорғау қосылған',
      'Құпиясөзін ұмытты',
      'Интернет баяулады',
      'Аккаунтын жойды'
    ],
    correct: 'B',
    explanation:
        'Екі факторлы қорғау бөтен құрылғыдан кіру әрекетін анықтап, ескерту жіберді.',
  ),
  _ReadingItem(
    topic: 'science',
    subtopic: 'inference',
    context:
        'Өсімдік тұрған бөлменің терезесі бірнеше күн жабық болды. Жапырақтары жарық жаққа қарай иіліп өсе бастады.',
    question: 'Мәтіннен қандай қорытынды жасауға болады?',
    options: [
      'Өсімдік жарыққа бағытталады',
      'Өсімдікке су қажет емес',
      'Жапырақ жарықтан қашады',
      'Терезе өсуді тоқтатады',
      'Өсімдік тек түнде өседі'
    ],
    correct: 'A',
    explanation:
        'Жапырақтардың жарық жаққа иілуі өсімдіктің жарыққа бағытталатынын көрсетеді.',
  ),
  _ReadingItem(
    topic: 'culture',
    subtopic: 'title',
    context:
        'Ауыл жастары ескі домбыраларды қалпына келтіріп, балаларға тегін күй үйрете бастады. Бірнеше айдан соң шағын ансамбль құрылып, мерекелік кеште өнер көрсетті.',
    question: 'Мәтінге ең лайық тақырыпты таңдаңыз.',
    options: [
      'Спорттық жарыс',
      'Күй дәстүрін жаңғырту',
      'Ауылдағы құрылыс',
      'Жаңа дүкен',
      'Саяхат жоспары'
    ],
    correct: 'B',
    explanation:
        'Мәтін домбыраны қалпына келтіру мен балаларға күй үйрету арқылы дәстүрді жалғастыру туралы.',
  ),
  _ReadingItem(
    topic: 'health',
    subtopic: 'sequence',
    context:
        'Данияр алдымен жүгіру аяқ киімін дайындады. Содан кейін денесін қыздырып, бес шақырым жүгірді. Жаттығу соңында су ішіп, тынысын қалпына келтірді.',
    question: 'Данияр жүгіруден бұрын не істеді?',
    options: [
      'Су ішті',
      'Денесін қыздырды',
      'Үйіне қайтты',
      'Бес шақырым жүрді',
      'Нәтижесін жазды'
    ],
    correct: 'B',
    explanation: 'Оқиға реті бойынша Данияр жүгіруден бұрын денесін қыздырды.',
  ),
  _ReadingItem(
    topic: 'economy',
    subtopic: 'purpose',
    context:
        'Отбасы ай сайынғы табысының бір бөлігін жинақ шотына аударады. Олар бұл қаражатты күтпеген шығындарға және болашақ оқу ақысына сақтайды.',
    question: 'Отбасының қаражат жинаудағы мақсаты қандай?',
    options: [
      'Күнделікті шығынды көбейту',
      'Болашақ қажеттіліктерге дайындалу',
      'Барлық ақшаны бір күнде жұмсау',
      'Табысты азайту',
      'Несие санын көбейту'
    ],
    correct: 'B',
    explanation:
        'Жинақ күтпеген шығындар мен болашақ оқу ақысын өтеуге арналған.',
  ),
  _ReadingItem(
    topic: 'technology',
    subtopic: 'word_meaning',
    context:
        'Жаңа бағдарлама қайталанатын есептерді автоматтандырды. Соның арқасында қызметкерлер күрделі талдауға көбірек уақыт бөле алды.',
    question: 'Мәтіндегі «автоматтандырды» сөзі қандай мағынада қолданылған?',
    options: [
      'Жұмысты қолмен көбейтті',
      'Үдерісті техника арқылы өздігінен орындатты',
      'Бағдарламаны өшірді',
      'Қызметкерлерді ауыстырды',
      'Есепті жасырды'
    ],
    correct: 'B',
    explanation:
        'Автоматтандыру — қайталанатын үдерісті техника немесе бағдарлама арқылы өздігінен орындату.',
  ),
  _ReadingItem(
    topic: 'society',
    subtopic: 'author_position',
    context:
        'Еріктілік қоғамдағы сенімді күшейтеді. Адамдар ортақ іске уақыт бөлгенде, мәселені бірлесіп шешудің тиімді екенін көреді. Сондықтан еріктілер бастамасын қолдау маңызды.',
    question: 'Автордың көзқарасын көрсетіңіз.',
    options: [
      'Еріктілік қажет емес',
      'Еріктілер бастамасын қолдау керек',
      'Ортақ жұмыс нәтиже бермейді',
      'Мәселені тек бір адам шешеді',
      'Уақыт бөлу зиян'
    ],
    correct: 'B',
    explanation:
        'Автор соңғы сөйлемде еріктілер бастамасын қолдаудың маңызды екенін тікелей білдіреді.',
  ),
  _ReadingItem(
    topic: 'geography',
    subtopic: 'comparison',
    context:
        'Таулы аймақта ауа температурасы биіктеген сайын төмендейді. Ал жазық жерде бірдей арақашықтықта биіктік айырмасы аз болғандықтан, температура өзгерісі де баяуырақ сезіледі.',
    question: 'Таулы және жазық аймақтың айырмашылығын анықтаңыз.',
    options: [
      'Екеуінде де биіктік өзгермейді',
      'Тауда биіктік артқан сайын температура тезірек төмендейді',
      'Жазықта ауа әрқашан суық',
      'Тауда температура өзгермейді',
      'Жазықта биіктік күрт өседі'
    ],
    correct: 'B',
    explanation:
        'Мәтінде тауда биіктікке байланысты температураның төмендеуі айқынырақ екені салыстырылған.',
  ),
];

class _ReadingItem {
  const _ReadingItem({
    required this.topic,
    required this.subtopic,
    required this.context,
    required this.question,
    required this.options,
    required this.correct,
    required this.explanation,
  });

  final String topic;
  final String subtopic;
  final String context;
  final String question;
  final List<String> options;
  final String correct;
  final String explanation;
}

const _historyItems = <_HistoryItem>[
  _HistoryItem(
    topic: 'kazakh_khanate',
    subtopic: 'formation',
    questionKk: 'Қазақ хандығының негізін қалаған хандарды көрсетіңіз.',
    questionRu: 'Укажите основателей Казахского ханства.',
    optionsKk: [
      'Абылай мен Әбілқайыр',
      'Керей мен Жәнібек',
      'Қасым мен Хақназар',
      'Тәуке мен Есім',
      'Кенесары мен Наурызбай'
    ],
    optionsRu: [
      'Абылай и Абулхаир',
      'Керей и Жанибек',
      'Касым и Хакназар',
      'Тауке и Есим',
      'Кенесары и Наурызбай'
    ],
    correct: 'B',
    explanationKk:
        'Керей мен Жәнібек сұлтандар Қазақ хандығының негізін қалады.',
    explanationRu: 'Султаны Керей и Жанибек основали Казахское ханство.',
  ),
  _HistoryItem(
    topic: 'kazakh_khanate',
    subtopic: 'formation_date',
    questionKk: 'Қазақ хандығының құрылған жылдарын көрсетіңіз.',
    questionRu: 'Укажите годы образования Казахского ханства.',
    optionsKk: [
      '1456–1457',
      '1465–1466',
      '1470–1471',
      '1485–1486',
      '1500–1501'
    ],
    optionsRu: [
      '1456–1457',
      '1465–1466',
      '1470–1471',
      '1485–1486',
      '1500–1501'
    ],
    correct: 'B',
    explanationKk: 'Қазақ хандығы 1465–1466 жылдары құрылды деп есептеледі.',
    explanationRu:
        'Датой образования Казахского ханства считаются 1465–1466 годы.',
  ),
  _HistoryItem(
    topic: 'kazakh_khanate',
    subtopic: 'laws',
    questionKk: '«Қасым ханның қасқа жолы» заңдар жинағын енгізген хан кім?',
    questionRu: 'Кто ввёл свод законов «Касым ханның қасқа жолы»?',
    optionsKk: [
      'Керей хан',
      'Қасым хан',
      'Есім хан',
      'Тәуке хан',
      'Хақназар хан'
    ],
    optionsRu: [
      'Керей хан',
      'Касым хан',
      'Есим хан',
      'Тауке хан',
      'Хакназар хан'
    ],
    correct: 'B',
    explanationKk: 'Бұл заңдар жинағы Қасым ханның атымен байланысты.',
    explanationRu: 'Этот свод законов связан с именем Касым хана.',
  ),
  _HistoryItem(
    topic: 'kazakh_khanate',
    subtopic: 'laws',
    questionKk: '«Есім ханның ескі жолы» заңдар жинағы қай ханға тиесілі?',
    questionRu: 'С именем какого хана связан свод «Есім ханның ескі жолы»?',
    optionsKk: [
      'Есім хан',
      'Абылай хан',
      'Жәңгір хан',
      'Кенесары хан',
      'Тәуке хан'
    ],
    optionsRu: [
      'Есим хан',
      'Абылай хан',
      'Жангир хан',
      'Кенесары хан',
      'Тауке хан'
    ],
    correct: 'A',
    explanationKk: 'Заңдар жинағы Есім ханның билігі кезінде қалыптасты.',
    explanationRu: 'Свод законов сформировался в период правления Есим хана.',
  ),
  _HistoryItem(
    topic: 'kazakh_khanate',
    subtopic: 'laws',
    questionKk: '«Жеті жарғы» заңдар жинағын жүйелеген хан кім?',
    questionRu: 'Какой хан систематизировал свод законов «Жеті жарғы»?',
    optionsKk: [
      'Тәуке хан',
      'Қасым хан',
      'Керей хан',
      'Абылай хан',
      'Бұрындық хан'
    ],
    optionsRu: [
      'Тауке хан',
      'Касым хан',
      'Керей хан',
      'Абылай хан',
      'Бурундук хан'
    ],
    correct: 'A',
    explanationKk: '«Жеті жарғы» Тәуке хан тұсында жүйеленді.',
    explanationRu: '«Жеті жарғы» был систематизирован при Тауке хане.',
  ),
  _HistoryItem(
    topic: 'dzungar_wars',
    subtopic: 'great_disaster',
    questionKk:
        '«Ақтабан шұбырынды, Алқакөл сұлама» оқиғасы қай жылы басталды?',
    questionRu:
        'В каком году началось бедствие «Ақтабан шұбырынды, Алқакөл сұлама»?',
    optionsKk: [
      '1710 жылы',
      '1718 жылы',
      '1723 жылы',
      '1729 жылы',
      '1731 жылы'
    ],
    optionsRu: [
      'В 1710 году',
      'В 1718 году',
      'В 1723 году',
      'В 1729 году',
      'В 1731 году'
    ],
    correct: 'C',
    explanationKk:
        'Жоңғар шапқыншылығына байланысты ауыр кезең 1723 жылы басталды.',
    explanationRu:
        'Тяжёлый период, связанный с джунгарским нашествием, начался в 1723 году.',
  ),
  _HistoryItem(
    topic: 'dzungar_wars',
    subtopic: 'battles',
    questionKk: 'Аңырақай шайқасында қазақ жасақтары кімдерге қарсы соғысты?',
    questionRu:
        'Против кого сражались казахские ополчения в Анракайской битве?',
    optionsKk: [
      'Қоқандықтарға',
      'Жоңғарларға',
      'Хиуалықтарға',
      'Бұхарлықтарға',
      'Қытай әскеріне'
    ],
    optionsRu: [
      'Кокандцам',
      'Джунгарам',
      'Хивинцам',
      'Бухарцам',
      'Китайской армии'
    ],
    correct: 'B',
    explanationKk:
        'Аңырақай шайқасы қазақ-жоңғар соғыстарының ірі шайқастарының бірі болды.',
    explanationRu:
        'Анракайская битва стала одним из крупнейших сражений казахско-джунгарских войн.',
  ),
  _HistoryItem(
    topic: 'russian_empire',
    subtopic: 'junior_zhuz',
    questionKk: '1731 жылы Ресей бодандығын қабылдаған Кіші жүз ханы кім?',
    questionRu:
        'Какой хан Младшего жуза принял российское подданство в 1731 году?',
    optionsKk: [
      'Абылай хан',
      'Әбілқайыр хан',
      'Кенесары хан',
      'Бөкей хан',
      'Уәли хан'
    ],
    optionsRu: [
      'Абылай хан',
      'Абулхаир хан',
      'Кенесары хан',
      'Букей хан',
      'Уали хан'
    ],
    correct: 'B',
    explanationKk: '1731 жылы Әбілқайыр хан Ресей бодандығын қабылдады.',
    explanationRu: 'В 1731 году российское подданство принял Абулхаир хан.',
  ),
  _HistoryItem(
    topic: 'national_liberation',
    subtopic: 'kenesary',
    questionKk: 'Қазақ хандығының соңғы ханы кім?',
    questionRu: 'Кто был последним ханом Казахского ханства?',
    optionsKk: [
      'Абылай хан',
      'Уәли хан',
      'Кенесары хан',
      'Бөкей хан',
      'Жәңгір хан'
    ],
    optionsRu: [
      'Абылай хан',
      'Уали хан',
      'Кенесары хан',
      'Букей хан',
      'Жангир хан'
    ],
    correct: 'C',
    explanationKk: 'Кенесары Қасымұлы — Қазақ хандығының соңғы ханы.',
    explanationRu:
        'Кенесары Касымов считается последним ханом Казахского ханства.',
  ),
  _HistoryItem(
    topic: 'national_liberation',
    subtopic: 'uprising_1916',
    questionKk: '1916 жылғы Торғай көтерілісінің басшысы кім?',
    questionRu: 'Кто возглавил Тургайское восстание 1916 года?',
    optionsKk: [
      'Амангелді Иманов',
      'Исатай Тайманұлы',
      'Сырым Датұлы',
      'Кенесары Қасымұлы',
      'Махамбет Өтемісұлы'
    ],
    optionsRu: [
      'Амангельды Иманов',
      'Исатай Тайманов',
      'Сырым Датов',
      'Кенесары Касымов',
      'Махамбет Утемисов'
    ],
    correct: 'A',
    explanationKk:
        'Торғайдағы 1916 жылғы көтеріліске Амангелді Иманов басшылық етті.',
    explanationRu:
        'Тургайское восстание 1916 года возглавил Амангельды Иманов.',
  ),
  _HistoryItem(
    topic: 'alash',
    subtopic: 'leaders',
    questionKk: '«Алаш» партиясының жетекшісі кім болды?',
    questionRu: 'Кто был лидером партии «Алаш»?',
    optionsKk: [
      'Ахмет Байтұрсынұлы',
      'Әлихан Бөкейхан',
      'Міржақып Дулатұлы',
      'Мағжан Жұмабаев',
      'Мұстафа Шоқай'
    ],
    optionsRu: [
      'Ахмет Байтурсынов',
      'Алихан Букейханов',
      'Миржакып Дулатов',
      'Магжан Жумабаев',
      'Мустафа Шокай'
    ],
    correct: 'B',
    explanationKk:
        'Әлихан Бөкейхан «Алаш» қозғалысы мен партиясының жетекшісі болды.',
    explanationRu: 'Алихан Букейханов был лидером движения и партии «Алаш».',
  ),
  _HistoryItem(
    topic: 'ancient_history',
    subtopic: 'saka',
    questionKk: 'Парсы патшасы Кирді жеңген сақ патшайымы кім?',
    questionRu: 'Какая царица саков победила персидского царя Кира?',
    optionsKk: ['Зарина', 'Томирис', 'Бопай', 'Айғаным', 'Домалақ ана'],
    optionsRu: ['Зарина', 'Томирис', 'Бопай', 'Айганым', 'Домалак ана'],
    correct: 'B',
    explanationKk: 'Массагет-сақ патшайымы Томирис Кирдің әскерін жеңді.',
    explanationRu:
        'Царица массагетов Томирис одержала победу над войском Кира.',
  ),
  _HistoryItem(
    topic: 'ancient_history',
    subtopic: 'golden_man',
    questionKk: '«Алтын адам» алғаш табылған қорғанды көрсетіңіз.',
    questionRu: 'Укажите курган, где впервые был найден «Золотой человек».',
    optionsKk: ['Берел', 'Бесшатыр', 'Есік', 'Шілікті', 'Аралтөбе'],
    optionsRu: ['Берель', 'Бесшатыр', 'Иссык', 'Шиликти', 'Аралтобе'],
    correct: 'C',
    explanationKk:
        'Алғашқы «Алтын адам» Алматы маңындағы Есік қорғанынан табылды.',
    explanationRu:
        'Первый «Золотой человек» был найден в Иссыкском кургане близ Алматы.',
  ),
  _HistoryItem(
    topic: 'turkic_period',
    subtopic: 'turkic_khaganate',
    questionKk: 'Түрік қағанатының негізін қалаған қаған кім?',
    questionRu: 'Кто основал Тюркский каганат?',
    optionsKk: [
      'Бумын қаған',
      'Күлтегін',
      'Білге қаған',
      'Тоныкөк',
      'Естеми қаған'
    ],
    optionsRu: [
      'Бумын каган',
      'Культегин',
      'Бильге каган',
      'Тоньюкук',
      'Истеми каган'
    ],
    correct: 'A',
    explanationKk: '552 жылы Бумын қаған Түрік қағанатының негізін қалады.',
    explanationRu: 'В 552 году Бумын каган основал Тюркский каганат.',
  ),
  _HistoryItem(
    topic: 'medieval_history',
    subtopic: 'otyrar',
    questionKk:
        'Моңғол шапқыншылығы кезінде Отырар қорғанысын басқарған билеуші кім?',
    questionRu:
        'Кто руководил обороной Отрара во время монгольского нашествия?',
    optionsKk: [
      'Қайырхан',
      'Күшлік хан',
      'Жошы хан',
      'Мұхаммед Хорезмшах',
      'Сұлу қаған'
    ],
    optionsRu: [
      'Каирхан',
      'Кучлук хан',
      'Джучи хан',
      'Мухаммед Хорезмшах',
      'Сулу каган'
    ],
    correct: 'A',
    explanationKk: 'Отырар қаласының қорғанысын Қайырхан басқарды.',
    explanationRu: 'Обороной города Отрар руководил Каирхан.',
  ),
  _HistoryItem(
    topic: 'soviet_period',
    subtopic: 'kazakh_assr',
    questionKk:
        '1920 жылы құрылған Қазақ АКСР-інің алғашқы астанасы қай қала болды?',
    questionRu:
        'Какой город был первой столицей Казахской АССР, образованной в 1920 году?',
    optionsKk: ['Орынбор', 'Қызылорда', 'Алматы', 'Семей', 'Ақмола'],
    optionsRu: ['Оренбург', 'Кызылорда', 'Алматы', 'Семей', 'Акмола'],
    correct: 'A',
    explanationKk: '1920–1925 жылдары Қазақ АКСР-інің астанасы Орынбор болды.',
    explanationRu: 'В 1920–1925 годах столицей Казахской АССР был Оренбург.',
  ),
  _HistoryItem(
    topic: 'independence',
    subtopic: 'declaration',
    questionKk:
        'Қазақстан Республикасының мемлекеттік тәуелсіздігі қашан жарияланды?',
    questionRu:
        'Когда была провозглашена государственная независимость Республики Казахстан?',
    optionsKk: [
      '1990 жылғы 25 қазан',
      '1991 жылғы 1 желтоқсан',
      '1991 жылғы 16 желтоқсан',
      '1992 жылғы 4 маусым',
      '1993 жылғы 28 қаңтар'
    ],
    optionsRu: [
      '25 октября 1990 года',
      '1 декабря 1991 года',
      '16 декабря 1991 года',
      '4 июня 1992 года',
      '28 января 1993 года'
    ],
    correct: 'C',
    explanationKk:
        'Қазақстанның мемлекеттік тәуелсіздігі 1991 жылғы 16 желтоқсанда жарияланды.',
    explanationRu:
        'Государственная независимость Казахстана была провозглашена 16 декабря 1991 года.',
  ),
  _HistoryItem(
    topic: 'independence',
    subtopic: 'symbols',
    questionKk:
        'Қазақстан Республикасының мемлекеттік рәміздері қай жылы қабылданды?',
    questionRu:
        'В каком году были приняты государственные символы Республики Казахстан?',
    optionsKk: [
      '1991 жылы',
      '1992 жылы',
      '1993 жылы',
      '1995 жылы',
      '1997 жылы'
    ],
    optionsRu: [
      'В 1991 году',
      'В 1992 году',
      'В 1993 году',
      'В 1995 году',
      'В 1997 году'
    ],
    correct: 'B',
    explanationKk:
        'Ту, Елтаңба және Әнұран 1992 жылы мемлекеттік рәміздер ретінде қабылданды.',
    explanationRu:
        'Флаг, герб и гимн были приняты как государственные символы в 1992 году.',
  ),
  _HistoryItem(
    topic: 'independence',
    subtopic: 'capital',
    questionKk:
        'Қазақстан астанасы Алматыдан Ақмолаға ресми түрде қай жылы көшірілді?',
    questionRu:
        'В каком году столица Казахстана была официально перенесена из Алматы в Акмолу?',
    optionsKk: [
      '1994 жылы',
      '1995 жылы',
      '1997 жылы',
      '1998 жылы',
      '2000 жылы'
    ],
    optionsRu: [
      'В 1994 году',
      'В 1995 году',
      'В 1997 году',
      'В 1998 году',
      'В 2000 году'
    ],
    correct: 'C',
    explanationKk: 'Астананы Ақмолаға көшіру 1997 жылы ресми жүзеге асырылды.',
    explanationRu:
        'Официальный перенос столицы в Акмолу состоялся в 1997 году.',
  ),
  _HistoryItem(
    topic: 'independence',
    subtopic: 'space',
    questionKk: 'Ғарышқа ұшқан тұңғыш қазақ кім?',
    questionRu: 'Кто стал первым казахом, полетевшим в космос?',
    optionsKk: [
      'Талғат Мұсабаев',
      'Тоқтар Әубәкіров',
      'Айдын Айымбетов',
      'Юрий Гагарин',
      'Виктор Пацаев'
    ],
    optionsRu: [
      'Талгат Мусабаев',
      'Токтар Аубакиров',
      'Айдын Аимбетов',
      'Юрий Гагарин',
      'Виктор Пацаев'
    ],
    correct: 'B',
    explanationKk:
        'Тоқтар Әубәкіров 1991 жылы ғарышқа ұшқан тұңғыш қазақ болды.',
    explanationRu:
        'Токтар Аубакиров стал первым казахом, полетевшим в космос, в 1991 году.',
  ),
];

class _HistoryItem {
  const _HistoryItem({
    required this.topic,
    required this.subtopic,
    required this.questionKk,
    required this.questionRu,
    required this.optionsKk,
    required this.optionsRu,
    required this.correct,
    required this.explanationKk,
    required this.explanationRu,
  });

  final String topic;
  final String subtopic;
  final String questionKk;
  final String questionRu;
  final List<String> optionsKk;
  final List<String> optionsRu;
  final String correct;
  final String explanationKk;
  final String explanationRu;
}

class _DemoContent {
  const _DemoContent({
    required this.topic,
    required this.subtopic,
    required this.text,
    required this.options,
    required this.correct,
    required this.explanation,
    required this.objective,
    this.secondCorrect,
    this.code,
    this.context,
  });
  final String topic;
  final String subtopic;
  final String text;
  final List<QuestionOption> options;
  final String correct;
  final String? secondCorrect;
  final String explanation;
  final String objective;
  final String? code;
  final String? context;
}
