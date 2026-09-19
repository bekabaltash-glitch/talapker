import 'package:flutter/widgets.dart';

enum AppLanguage { kk, ru }

extension AppLanguageX on AppLanguage {
  Locale get locale => Locale(name);
  String get label => this == AppLanguage.kk ? 'Қазақша' : 'Русский';
}

class AppStrings {
  const AppStrings(this.language);

  final AppLanguage language;

  static const _kk = <String, String>{
    'appName': 'TALAPKER',
    'tagline': 'ҰБТ-ға дайындықты жаңа деңгейге шығар',
    'next': 'Жалғастыру',
    'start': 'Бастау',
    'home': 'Басты бет',
    'practice': 'Жаттығу',
    'stats': 'Статистика',
    'profile': 'Профиль',
    'days': 'ҰБТ-ға дейін',
    'dayUnit': 'күн',
    'target': 'Мақсат',
    'average': 'Орташа балл',
    'mock': 'Пробный ҰБТ бастау',
    'quick': 'Жылдам тест',
    'topic': 'Тақырып бойынша',
    'mistakes': 'Қате сұрақтар',
    'daily': 'Күнделікті тест',
    'hello': 'Қайырлы күн, Талапкер 👋',
    'progress': 'Пәндер бойынша прогресс',
    'examTitle': 'Толық ҰБТ',
    'questions': 'тапсырма',
    'minutes': 'минут',
    'maxScore': 'Максималды балл',
    'beginExam': 'Тесті бастау',
    'previous': 'Алдыңғы',
    'nextQuestion': 'Келесі',
    'flag': 'Белгілеу',
    'submit': 'Тесті аяқтау',
    'result': 'ҰБТ нәтижесі',
    'correct': 'Дұрыс',
    'incorrect': 'Қате',
    'unanswered': 'Жауапсыз',
    'timeSpent': 'Уақыт',
    'review': 'Қателерді талдау',
    'estimate': 'Болжамды ҰБТ балы',
    'estimateNote': 'Бұл соңғы нәтижелерге негізделген болжам, кепілдік емес.',
  };

  static const _ru = <String, String>{
    'appName': 'TALAPKER',
    'tagline': 'Подними подготовку к ЕНТ на новый уровень',
    'next': 'Продолжить',
    'start': 'Начать',
    'home': 'Главная',
    'practice': 'Практика',
    'stats': 'Статистика',
    'profile': 'Профиль',
    'days': 'До ЕНТ',
    'dayUnit': 'дней',
    'target': 'Цель',
    'average': 'Средний балл',
    'mock': 'Начать пробный ЕНТ',
    'quick': 'Быстрый тест',
    'topic': 'По теме',
    'mistakes': 'Работа над ошибками',
    'daily': 'Ежедневный тест',
    'hello': 'Добрый день, Абитуриент 👋',
    'progress': 'Прогресс по предметам',
    'examTitle': 'Полный ЕНТ',
    'questions': 'заданий',
    'minutes': 'минут',
    'maxScore': 'Максимальный балл',
    'beginExam': 'Начать тест',
    'previous': 'Назад',
    'nextQuestion': 'Далее',
    'flag': 'Отметить',
    'submit': 'Завершить тест',
    'result': 'Результат ЕНТ',
    'correct': 'Верно',
    'incorrect': 'Ошибки',
    'unanswered': 'Без ответа',
    'timeSpent': 'Время',
    'review': 'Разбор ошибок',
    'estimate': 'Прогноз балла ЕНТ',
    'estimateNote': 'Это оценка по последним результатам, а не гарантия.',
  };

  String t(String key) => (language == AppLanguage.kk ? _kk : _ru)[key] ?? key;
}
