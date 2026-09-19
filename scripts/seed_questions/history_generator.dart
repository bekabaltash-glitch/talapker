import 'generator_core.dart';

QuestionBody generateHistory(int n, String difficulty) {
  final fact = _facts[(n - 1) % _facts.length];
  final mode = ((n - 1) ~/ _facts.length) % 10;
  switch (mode) {
    case 0:
      return QuestionBody(
        topic: fact.topic,
        subtopic: 'event_and_actor',
        text:
            '${fact.event} оқиғасымен немесе үдерісімен байланысты дұрыс жауапты таңдаңыз.',
        choices: singleChoices(
          fact.subject,
          _otherValues(fact, (item) => item.subject),
        ),
        explanation:
            '${fact.event} — ${fact.subject} атауымен тікелей байланысты. ${fact.significance}',
        objective:
            'Тарихи оқиға мен оған қатысты тұлғаны немесе ұғымды анықтау',
      );
    case 1:
      return QuestionBody(
        topic: fact.topic,
        subtopic: 'actor_and_event',
        text: '${fact.subject} туралы дұрыс тарихи тұжырымды табыңыз.',
        choices: singleChoices(
          fact.event,
          _otherValues(fact, (item) => item.event),
        ),
        explanation:
            '${fact.subject} үшін дұрыс тұжырым: ${fact.event}. ${fact.significance}',
        objective: 'Тарихи тұлға немесе ұғым туралы дұрыс тұжырымды таңдау',
      );
    case 2:
      return QuestionBody(
        topic: fact.topic,
        subtopic: 'chronology_date',
        text: '${fact.event} қай жылы немесе кезеңде болды?',
        choices: singleChoices(
          fact.year,
          _otherValues(fact, (item) => item.year),
        ),
        explanation:
            '${fact.event} ${fact.year} кезеңіне жатады. ${fact.significance}',
        objective: 'Қазақстан тарихындағы оқиғаның уақытын анықтау',
      );
    case 3:
      final others = _otherFacts(fact);
      return QuestionBody(
        topic: fact.topic,
        subtopic: 'date_event_pair',
        text:
            'Датасы мен оқиғасы дұрыс сәйкестендірілген нұсқаны таңдаңыз: ${fact.year}.',
        choices: singleChoices('${fact.year} — ${fact.event}', [
          '${fact.year} — ${others[0].event}',
          '${others[1].year} — ${fact.event}',
          '${others[2].year} — ${others[3].event}',
          '${others[3].year} — ${others[1].event}',
        ]),
        explanation:
            'Дұрыс жұп: ${fact.year} — ${fact.event}. ${fact.significance}',
        objective: 'Тарихи дата мен оқиғаны сәйкестендіру',
      );
    case 4:
      final group = _chronologyGroup(fact, 5);
      final earliest = [...group]..sort((a, b) => a.order.compareTo(b.order));
      return QuestionBody(
        topic: fact.topic,
        subtopic: 'chronology_earliest',
        text:
            'Келесі оқиғалардың ең ерте болғанын анықтаңыз: ${group.map((item) => item.event).join('; ')}.',
        choices: singleChoices(
          earliest.first.event,
          group
              .where((item) => item != earliest.first)
              .map((item) => item.event),
        ),
        explanation:
            '${earliest.first.event} (${earliest.first.year}) берілген оқиғалардың ішінде ең ерте болды.',
        objective: 'Тарихи оқиғалардың хронологиялық ретін анықтау',
      );
    case 5:
      final group = _chronologyGroup(fact, 5);
      final ordered = [...group]..sort((a, b) => b.order.compareTo(a.order));
      return QuestionBody(
        topic: fact.topic,
        subtopic: 'chronology_latest',
        text:
            'Келесі оқиғалардың ең кейін болғанын анықтаңыз: ${group.map((item) => item.event).join('; ')}.',
        choices: singleChoices(
          ordered.first.event,
          group
              .where((item) => item != ordered.first)
              .take(4)
              .map((item) => item.event),
        ),
        explanation:
            '${ordered.first.event} (${ordered.first.year}) берілген оқиғалардың ішінде ең кейін болды.',
        objective: 'Тарихи оқиғаларды уақыт бойынша салыстыру',
      );
    case 6:
      return QuestionBody(
        topic: fact.topic,
        subtopic: 'historical_significance',
        text: '${fact.event} оқиғасының тарихи маңызын дұрыс көрсетіңіз.',
        choices: singleChoices(
          fact.significance,
          _otherValues(fact, (item) => item.significance),
        ),
        explanation: '${fact.event} оқиғасының маңызы: ${fact.significance}',
        objective: 'Тарихи оқиғаның маңызын түсіндіру',
      );
    case 7:
      return QuestionBody(
        topic: fact.topic,
        subtopic: 'significance_to_event',
        text:
            '«${fact.significance}» деген сипаттамаға сәйкес тарихи оқиғаны таңдаңыз.',
        choices: singleChoices(
          fact.event,
          _otherValues(fact, (item) => item.event),
        ),
        explanation:
            'Берілген сипаттама ${fact.event.toLowerCase()} оқиғасына қатысты.',
        objective: 'Тарихи маңызы бойынша оқиғаны тану',
      );
    case 8:
      final otherTopics = <String>{};
      final distractors = <String>[];
      for (final item in _facts) {
        if (item.topic != fact.topic && otherTopics.add(item.topic)) {
          distractors.add(item.event);
        }
        if (distractors.length == 4) break;
      }
      return QuestionBody(
        topic: fact.topic,
        subtopic: 'period_classification',
        text:
            '«${_topicLabels[fact.topic]}» кезеңіне жататын оқиғаны таңдаңыз.',
        choices: singleChoices(fact.event, distractors),
        explanation:
            '${fact.event} — ${fact.year}; бұл ${_topicLabels[fact.topic]!.toLowerCase()} кезеңіне жатады.',
        objective: 'Тарихи оқиғаны тиісті кезеңге жіктеу',
      );
    default:
      final sorted = [..._facts]..sort((a, b) => a.order.compareTo(b.order));
      final firstIndex =
          sorted.indexOf(fact).clamp(0, sorted.length - 2).toInt();
      final first = sorted[firstIndex];
      final second = sorted[firstIndex + 1];
      final third =
          sorted[(firstIndex + 3).clamp(0, sorted.length - 1).toInt()];
      return QuestionBody(
        topic: fact.topic,
        subtopic: 'chronology_pair',
        text:
            '«${first.event}» және «${second.event}» оқиғаларына қатысты хронологиялық реті дұрыс жұпты таңдаңыз.',
        choices: singleChoices('${first.event} → ${second.event}', [
          '${second.event} → ${first.event}',
          '${third.event} → ${first.event}',
          '${second.event} → ${third.event}',
          '${first.event} → ${first.event}',
        ]),
        explanation:
            '${first.event} — ${first.year}, ал ${second.event} — ${second.year}. Сондықтан дұрыс рет: бірінші оқиға, кейін екінші оқиға.',
        objective: 'Екі тарихи оқиғаның хронологиялық ретін белгілеу',
      );
  }
}

List<String> _otherValues(
  _HistoryFact fact,
  String Function(_HistoryFact) selector,
) {
  final result = <String>[];
  final seen = <String>{selector(fact)};
  for (final item in [
    ..._facts.where((item) => item.topic == fact.topic),
    ..._facts
  ]) {
    final value = selector(item);
    if (seen.add(value)) result.add(value);
    if (result.length == 4) return result;
  }
  throw StateError('Not enough history distractors for ${fact.event}');
}

List<_HistoryFact> _otherFacts(_HistoryFact fact) {
  final result = <_HistoryFact>[];
  for (final item in [
    ..._facts.where((item) => item.topic == fact.topic),
    ..._facts
  ]) {
    if (item != fact && !result.contains(item)) result.add(item);
    if (result.length == 4) return result;
  }
  return result;
}

List<_HistoryFact> _chronologyGroup(_HistoryFact fact, int count) {
  final sorted = [..._facts]..sort((a, b) => a.order.compareTo(b.order));
  final start = sorted.indexOf(fact);
  final result = <_HistoryFact>[];
  for (var offset = 0; result.length < count; offset++) {
    final item = sorted[(start + offset * 7) % sorted.length];
    if (!result.contains(item)) result.add(item);
  }
  return result;
}

const _topicLabels = <String, String>{
  'ancient': 'Ежелгі Қазақстан',
  'medieval': 'Орта ғасырлардағы Қазақстан',
  'early_modern': 'Жаңа дәуірдегі Қазақстан',
  'twentieth_century_first_half': 'XX ғасырдың бірінші жартысы',
  'twentieth_century_second_half': 'XX ғасырдың екінші жартысы',
  'independence': 'Тәуелсіз Қазақстан',
};

const _facts = <_HistoryFact>[
  _HistoryFact(
      'ancient',
      'б.з.б. IV мыңжылдық',
      -3500,
      'Ботай мәдениеті',
      'Солтүстік Қазақстандағы Ботай қонысында жылқыны қолға үйрету кең тарады',
      'Ботай ескерткіштері жылқы шаруашылығының ерте дамуын көрсетеді.'),
  _HistoryFact(
      'ancient',
      'б.з.б. XVIII–VIII ғғ.',
      -1300,
      'Андрон мәдениеті',
      'Қазақстан аумағында қола дәуіріндегі Андрон мәдениеті таралды',
      'Бұл мәдениет қола металлургиясы, мал шаруашылығы және егіншілікпен ерекшеленді.'),
  _HistoryFact(
      'ancient',
      'б.з.б. VIII–III ғғ.',
      -600,
      'Сақ тайпалары',
      'Қазақстан аумағын сақ тайпалары мекендеді',
      'Сақ қоғамы көшпелі мәдениет пен аң стиліндегі өнердің дамуына үлес қосты.'),
  _HistoryFact(
      'ancient',
      'б.з.б. 530 жыл',
      -530,
      'Томирис',
      'Сақ-массагет патшайымы Томирис Кир әскеріне қарсы күресті',
      'Оқиға сақ тайпаларының тәуелсіздігін қорғау тарихында белгілі болды.'),
  _HistoryFact(
      'ancient',
      'б.з.б. II ғасыр',
      -150,
      'Үйсіндер',
      'Үйсін мемлекетінің орталығы Чигу қаласы болды',
      'Үйсіндер Жетісуда мемлекеттік бірлестік құрды.'),
  _HistoryFact(
      'ancient',
      'б.з.б. II ғасыр',
      -140,
      'Қаңлылар',
      'Қаңлы мемлекеті Сырдарияның орта ағысында қалыптасты',
      'Қаңлылар Ұлы Жібек жолы бойындағы саудаға қатысты.'),
  _HistoryFact(
      'ancient',
      '1969–1970 жылдар',
      1969,
      'Кемел Ақышев',
      'Есік қорғанындағы «Алтын адамды» зерттеген археологиялық топты Кемел Ақышев басқарды',
      'Бұл олжа сақ дәуірі өнері мен қоғамын зерттеудің маңызды дерегіне айналды.'),
  _HistoryFact(
      'ancient',
      'б.з.б. III–I ғғ.',
      -200,
      'Ғұндар',
      'Мөде тұсында ғұн мемлекеті күшейді',
      'Ғұн бірлестігі Еуразиядағы саяси және этникалық үдерістерге ықпал етті.'),
  _HistoryFact(
      'medieval',
      '552 жыл',
      552,
      'Бумын қаған',
      'Бумын қаған Түрік қағанатының негізін қалады',
      'Түрік қағанаты түркі тайпаларын ірі саяси бірлестікке біріктірді.'),
  _HistoryFact(
      'medieval',
      '603 жыл',
      603,
      'Батыс Түрік қағанаты',
      'Түрік қағанаты Батыс және Шығыс қағанаттарға бөлінді',
      'Қазақстан аумағының басым бөлігі Батыс Түрік қағанатына кірді.'),
  _HistoryFact(
      'medieval',
      '704 жыл',
      704,
      'Түргеш қағанаты',
      'Жетісуда Түргеш қағанаты құрылды',
      'Түргештер Жетісуда саяси билікті қолға алып, сыртқы қауіпке қарсы күресті.'),
  _HistoryFact(
      'medieval',
      '756 жыл',
      756,
      'Қарлұқтар',
      'Қарлұқтар Жетісуда саяси үстемдік орнатты',
      'Қарлұқ бірлестігі кейінгі Қарахан мемлекетінің қалыптасуына негіз болды.'),
  _HistoryFact(
      'medieval',
      'IX–XI ғғ.',
      900,
      'Оғыз мемлекеті',
      'Оғыз мемлекетінің астанасы Янгикент болды',
      'Оғыздар Сырдарияның төменгі ағысы мен Арал маңында мемлекет құрды.'),
  _HistoryFact(
      'medieval',
      '942 жыл',
      942,
      'Қарахан мемлекеті',
      'Қарахан мемлекетінің құрылуы Баласағұнды алумен байланысты болды',
      'Қарахан мемлекеті түркі халықтарының ортағасырлық мемлекеттілігін дамытты.'),
  _HistoryFact(
      'medieval',
      '960 жыл',
      960,
      'Қарахан мемлекеті',
      'Қарахан мемлекетінде ислам мемлекеттік дін болып жарияланды',
      'Исламның қабылдануы аймақтың мәдени және қоғамдық дамуына ықпал етті.'),
  _HistoryFact(
      'medieval',
      '1219 жыл',
      1219,
      'Отырар қорғанысы',
      'Моңғол әскерінің Қазақстан мен Орта Азияға жорығы Отырарды қоршаудан басталды',
      'Отырар қорғанысы моңғол шапқыншылығына қарсы күрестің символына айналды.'),
  _HistoryFact(
      'medieval',
      'XIII ғасырдың 40-жылдары',
      1240,
      'Алтын Орда',
      'Батый хан тұсында Алтын Орда мемлекеті қалыптасты',
      'Алтын Орда Еуразиядағы ірі ортағасырлық мемлекеттердің бірі болды.'),
  _HistoryFact(
      'medieval',
      '1348 жыл',
      1348,
      'Моғолстан',
      'Тоғылық-Темір Моғолстанның алғашқы ханы болды',
      'Моғолстан Жетісу мен Шығыс Түркістан аумағында құрылды.'),
  _HistoryFact(
      'medieval',
      '1428 жыл',
      1428,
      'Әбілқайыр хандығы',
      'Әбілқайыр Дешті Қыпшақтағы хан болып сайланды',
      'Әбілқайыр хандығындағы қайшылықтар Керей мен Жәнібектің бөлінуіне әсер етті.'),
  _HistoryFact(
      'medieval',
      '1465–1466 жылдар',
      1465,
      'Керей мен Жәнібек',
      'Керей мен Жәнібек сұлтандар Қазақ хандығының негізін қалады',
      'Қазақ хандығының құрылуы қазақ мемлекеттілігінің жаңа кезеңін бастады.'),
  _HistoryFact(
      'medieval',
      '1511 жыл',
      1511,
      'Қасым хан',
      'Қасым хан Қазақ хандығының билігіне келді',
      'Оның тұсында хандықтың аумағы кеңейіп, «Қасым ханның қасқа жолы» қалыптасты.'),
  _HistoryFact(
      'medieval',
      '1538 жыл',
      1538,
      'Хақназар хан',
      'Хақназар хан Қазақ хандығын қайта күшейтуге кірісті',
      'Хақназар билігі хандықтың саяси тұтастығын қалпына келтіруге ықпал етті.'),
  _HistoryFact(
      'medieval',
      '1598 жыл',
      1598,
      'Есім хан',
      'Есім хан Қазақ хандығының билігіне келді',
      'Оның аты «Есім ханның ескі жолы» заңдар жүйесімен байланысты.'),
  _HistoryFact(
      'early_modern',
      '1643 жыл',
      1643,
      'Жәңгір хан',
      'Жәңгір хан Орбұлақ шайқасында жоңғарларға қарсы қол басқарды',
      'Орбұлақ шайқасы аз қолмен тиімді қорғаныс ұйымдастырудың үлгісі болды.'),
  _HistoryFact(
      'early_modern',
      '1680–1715 жылдар',
      1680,
      'Тәуке хан',
      'Тәуке ханның тұсында «Жеті жарғы» заңдар жинағы жүйеленді',
      '«Жеті жарғы» қазақ қоғамындағы құқықтық нормаларды реттеді.'),
  _HistoryFact(
      'early_modern',
      '1723 жыл',
      1723,
      '«Ақтабан шұбырынды»',
      'Жоңғар шапқыншылығы салдарынан «Ақтабан шұбырынды, Алқакөл сұлама» басталды',
      'Бұл кезең халықтың жаппай босуы мен ауыр шығынына әкелді.'),
  _HistoryFact(
      'early_modern',
      '1729–1730 жылдар',
      1729,
      'Аңырақай шайқасы',
      'Қазақ жасақтары Аңырақай шайқасында жоңғарларға соққы берді',
      'Жеңіс үш жүз жасақтарының бірлескен күресінің нәтижесін көрсетті.'),
  _HistoryFact(
      'early_modern',
      '1731 жыл',
      1731,
      'Әбілқайыр хан',
      'Кіші жүз ханы Әбілқайыр Ресей бодандығын қабылдауға ант берді',
      'Оқиға Қазақстанның Ресей империясына қосылу үдерісінің басталуына әсер етті.'),
  _HistoryFact(
      'early_modern',
      '1771 жыл',
      1771,
      'Абылай хан',
      'Абылай үш жүздің ханы болып сайланды',
      'Абылай хан сыртқы саясатта қазақ жерінің тұтастығын сақтауға ұмтылды.'),
  _HistoryFact(
      'early_modern',
      '1783–1797 жылдар',
      1783,
      'Сырым Датұлы',
      'Сырым Датұлы бастаған ұлт-азаттық қозғалыс өтті',
      'Қозғалыс отарлық қысым мен жер мәселесіне қарсы бағытталды.'),
  _HistoryFact(
      'early_modern',
      '1836–1838 жылдар',
      1836,
      'Исатай мен Махамбет',
      'Бөкей Ордасында Исатай мен Махамбет бастаған көтеріліс өтті',
      'Көтеріліс әлеуметтік теңсіздік пен отарлық саясатқа қарсы бағытталды.'),
  _HistoryFact(
      'early_modern',
      '1837–1847 жылдар',
      1837,
      'Кенесары Қасымұлы',
      'Кенесары Қасымұлы бастаған ұлт-азаттық қозғалыс өтті',
      'Қозғалыс қазақ мемлекеттілігін қалпына келтіруді мақсат етті.'),
  _HistoryFact(
      'early_modern',
      '1867–1868 жылдар',
      1867,
      'Әкімшілік реформалар',
      'Қазақстанда 1867–1868 жылдардағы уақытша ережелер енгізілді',
      'Реформалар отарлық әкімшілік басқаруды күшейтті.'),
  _HistoryFact(
      'early_modern',
      '1916 жыл',
      1916,
      'Амангелді Иманов',
      '1916 жылғы ұлт-азаттық көтерілістің Торғай ошағын Амангелді Иманов басқарды',
      'Көтеріліс патшаның тыл жұмысына алу жарлығы мен отарлық саясатқа қарсы болды.'),
  _HistoryFact(
      'twentieth_century_first_half',
      '1917 жыл',
      1917,
      'Алаш партиясы',
      'Қазақ зиялылары Алаш партиясын құрды',
      'Алаш қайраткерлері ұлттық автономия мен демократиялық жаңғыру идеясын ұсынды.'),
  _HistoryFact(
      'twentieth_century_first_half',
      '1917 жылғы желтоқсан',
      1917,
      'Алаш автономиясы',
      'Екінші жалпықазақ съезінде Алаш автономиясы жарияланды',
      'Алашорда ұлттық мемлекеттілік идеясын саяси деңгейде көтерді.'),
  _HistoryFact(
      'twentieth_century_first_half',
      '1920 жыл',
      1920,
      'Қазақ АКСР-і',
      'Қазақ автономиялық кеңестік социалистік республикасы құрылды',
      'Автономияның алғашқы астанасы Орынбор болды.'),
  _HistoryFact(
      'twentieth_century_first_half',
      '1925 жыл',
      1925,
      'Қызылорда',
      'Қазақ АКСР-інің астанасы Ақмешітке көшіріліп, қала Қызылорда аталды',
      'Осы жылы халықтың тарихи «қазақ» атауы ресми қалпына келтірілді.'),
  _HistoryFact(
      'twentieth_century_first_half',
      '1929 жыл',
      1929,
      'Алматы',
      'Қазақ АКСР-інің астанасы Алматыға көшірілді',
      'Алматы ұзақ уақыт республиканың саяси және мәдени орталығы болды.'),
  _HistoryFact(
      'twentieth_century_first_half',
      '1929–1931 жылдар',
      1929,
      'Ұжымдастыруға қарсы көтерілістер',
      'Қазақстанда күштеп ұжымдастыруға қарсы халық наразылықтары өтті',
      'Наразылықтар әкімшілік қысым мен дәстүрлі шаруашылықтың бұзылуына жауап болды.'),
  _HistoryFact(
      'twentieth_century_first_half',
      '1931–1933 жылдар',
      1931,
      'Ашаршылық',
      'Қазақстанда жаппай ашаршылық орын алды',
      'Күштеп ұжымдастыру мен отырықшыландыру демографиялық апатқа әкелді.'),
  _HistoryFact(
      'twentieth_century_first_half',
      '1937–1938 жылдар',
      1937,
      'Саяси қуғын-сүргін',
      'Қазақстан зиялылары жаппай саяси қуғын-сүргінге ұшырады',
      'Қуғын-сүргін ұлттық интеллигенция мен қоғамға ауыр зардап әкелді.'),
  _HistoryFact(
      'twentieth_century_first_half',
      '1941 жыл',
      1941,
      '316-атқыштар дивизиясы',
      'Алматыда генерал Иван Панфилов басқарған 316-атқыштар дивизиясы жасақталды',
      'Дивизия Мәскеу түбіндегі шайқаста ерлік көрсетті.'),
  _HistoryFact(
      'twentieth_century_second_half',
      '1954 жыл',
      1954,
      'Тың игеру',
      'Қазақстанда тың және тыңайған жерлерді игеру науқаны басталды',
      'Науқан астық өндірісін өсіргенімен, экологиялық және демографиялық салдар туғызды.'),
  _HistoryFact(
      'twentieth_century_second_half',
      '1957 жыл',
      1957,
      'Байқоңыр',
      'Байқоңырдан Жердің алғашқы жасанды серігі ұшырылды',
      'Байқоңыр ғарыш зерттеулерінің әлемдік орталықтарының біріне айналды.'),
  _HistoryFact(
      'twentieth_century_second_half',
      '1961 жыл',
      1961,
      'Юрий Гагарин',
      'Байқоңырдан адамзаттың тұңғыш ғарышкері Юрий Гагарин ұшты',
      'Бұл ұшу адамзаттың ғарыш дәуіріндегі тарихи жетістік болды.'),
  _HistoryFact(
      'twentieth_century_second_half',
      '1986 жылғы желтоқсан',
      1986,
      'Желтоқсан оқиғасы',
      'Алматыда Желтоқсан оқиғасы болды',
      'Жастардың наразылығы ұлттық сана мен тәуелсіздікке ұмтылыстың көрінісіне айналды.'),
  _HistoryFact(
      'independence',
      '1990 жылғы 25 қазан',
      1990,
      'Егемендік декларациясы',
      'Қазақ КСР-інің мемлекеттік егемендігі туралы декларация қабылданды',
      'Құжат республиканың мемлекеттік дербестігін құқықтық тұрғыдан бекітті.'),
  _HistoryFact(
      'independence',
      '1991 жылғы 16 желтоқсан',
      1991,
      'Қазақстан Республикасының тәуелсіздігі',
      'Қазақстан Республикасының мемлекеттік тәуелсіздігі жарияланды',
      'Қазақстан тәуелсіз мемлекет ретінде жаңа даму кезеңіне өтті.'),
  _HistoryFact(
      'independence',
      '1992 жылғы 2 наурыз',
      1992,
      'Біріккен Ұлттар Ұйымы',
      'Қазақстан Біріккен Ұлттар Ұйымына мүше болды',
      'Бұл Қазақстанның халықаралық қауымдастыққа толыққанды қатысуын нығайтты.'),
  _HistoryFact(
      'independence',
      '1992 жылғы 4 маусым',
      1992,
      'Мемлекеттік рәміздер',
      'Қазақстанның Мемлекеттік Туы мен Елтаңбасы қабылданды',
      'Мемлекеттік рәміздер елдің тәуелсіздігі мен бірегейлігін білдіреді.'),
  _HistoryFact(
      'independence',
      '1993 жылғы 15 қараша',
      1993,
      'Теңге',
      'Қазақстанның ұлттық валютасы теңге айналымға енгізілді',
      'Ұлттық валюта дербес ақша-несие саясатын жүргізуге мүмкіндік берді.'),
  _HistoryFact(
      'independence',
      '1995 жылғы 30 тамыз',
      1995,
      'Қазақстан Конституциясы',
      'Республикалық референдумда қолданыстағы Конституция қабылданды',
      'Конституция мемлекеттік құрылым мен азаматтардың негізгі құқықтарын бекітті.'),
  _HistoryFact(
      'independence',
      '1997 жылғы 10 желтоқсан',
      1997,
      'Ақмола',
      'Ақмола Қазақстанның астанасы болып ресми жарияланды',
      'Астананы көшіру елдің жаңа әкімшілік және саяси орталығын қалыптастырды.'),
  _HistoryFact(
      'independence',
      '2017 жыл',
      2017,
      'EXPO-2017',
      'Астанада «Болашақ энергиясы» тақырыбындағы EXPO-2017 көрмесі өтті',
      'Көрме жаңартылатын энергия мен халықаралық ынтымақтастықты насихаттады.'),
];

class _HistoryFact {
  const _HistoryFact(
    this.topic,
    this.year,
    this.order,
    this.subject,
    this.event,
    this.significance,
  );

  final String topic;
  final String year;
  final int order;
  final String subject;
  final String event;
  final String significance;
}
