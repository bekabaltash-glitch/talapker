import 'generator_core.dart';

QuestionBody generateMathematics(
  int n,
  String type,
  String difficulty,
) {
  if (type == 'multipleChoice') return _multiple(n);
  if (type == 'matching') return _matching(n);
  if (type == 'contextSingle') return _context(n, difficulty);
  return _single(n, difficulty);
}

QuestionBody _single(int n, String difficulty) {
  final variant = (n - 1) ~/ 18;
  switch ((n - 1) % 18) {
    case 0:
      final a = 2 + n % 7;
      final x = 3 + variant;
      final b = 1 + n % 9;
      final c = a * x + b;
      return QuestionBody(
        topic: 'equations',
        subtopic: 'linear',
        text: '$a·x + $b = $c теңдеуін шешіңіз.',
        choices: integerChoices(x),
        explanation:
            'Екі жақтан $b-ді азайтамыз: ${a * x}. Оны $a-ге бөлеміз: x = $x.',
        objective: 'Сызықтық теңдеуді баламалы түрлендіру арқылы шешу',
      );
    case 1:
      final root = 2 + variant;
      final other = -(1 + n % 7);
      final sum = root + other;
      final product = root * other;
      return QuestionBody(
        topic: 'equations',
        subtopic: 'quadratic',
        text:
            'x² ${sum < 0 ? '+' : '−'} ${sum.abs()}x ${product < 0 ? '−' : '+'} ${product.abs()} = 0 теңдеуінің оң түбірін табыңыз.',
        choices: integerChoices(root),
        explanation:
            'Көпмүше (x − $root)(x ${other < 0 ? '+' : '−'} ${other.abs()}) түріне жіктеледі. Түбірлері $root және $other, оң түбірі — $root.',
        objective: 'Квадрат теңдеуді көбейткіштерге жіктеп шешу',
      );
    case 2:
      final base = 2 + variant % 5;
      final firstPower = 2 + variant % 3;
      final secondPower = 2 + (variant ~/ 3) % 3;
      final power = firstPower + secondPower;
      var value = 1;
      for (var i = 0; i < power; i++) {
        value *= base;
      }
      return QuestionBody(
        topic: 'numbers',
        subtopic: 'powers',
        text: '$base^$firstPower · $base^$secondPower өрнегінің мәнін табыңыз.',
        choices: integerChoices(value, step: base),
        explanation:
            'Негіздері бірдей дәрежелер көбейтілгенде көрсеткіштері қосылады: $base^${firstPower + secondPower} = $value.',
        objective: 'Дәрежелерді көбейту қасиетін қолдану',
      );
    case 3:
      final root = 5 + variant;
      final square = root * root;
      return QuestionBody(
        topic: 'numbers',
        subtopic: 'radicals',
        text: '√$square өрнегінің арифметикалық мәнін табыңыз.',
        choices: integerChoices(root),
        explanation:
            '$root² = $square және арифметикалық квадрат түбір теріс емес. Сондықтан √$square = $root.',
        objective: 'Арифметикалық квадрат түбірді есептеу',
      );
    case 4:
      final base = 2 + variant % 4;
      final exponent = 2 + variant ~/ 4;
      var argument = 1;
      for (var i = 0; i < exponent; i++) {
        argument *= base;
      }
      return QuestionBody(
        topic: 'numbers',
        subtopic: 'logarithms',
        text: 'log₍$base₎$argument мәнін табыңыз.',
        choices: integerChoices(exponent),
        explanation:
            '$base^$exponent = $argument болғандықтан, логарифмнің анықтамасы бойынша log₍$base₎$argument = $exponent.',
        objective: 'Логарифмді оның анықтамасы арқылы есептеу',
      );
    case 5:
      final first = 3 + variant;
      final difference = 2 + n % 7;
      final position = 6 + n % 6;
      final term = first + (position - 1) * difference;
      return QuestionBody(
        topic: 'sequences',
        subtopic: 'arithmetic_progression',
        text:
            'Арифметикалық прогрессияда a₁ = $first, d = $difference. a₍$position₎ мүшесін табыңыз.',
        choices: integerChoices(term, step: difference),
        explanation:
            'aₙ = a₁ + (n−1)d. Сондықтан a₍$position₎ = $first + ${position - 1}·$difference = $term.',
        objective: 'Арифметикалық прогрессияның n-ші мүшесін есептеу',
      );
    case 6:
      final first = 1 + variant;
      final ratio = 2 + n % 3;
      final position = 4 + n % 3;
      var term = first;
      for (var i = 1; i < position; i++) {
        term *= ratio;
      }
      return QuestionBody(
        topic: 'sequences',
        subtopic: 'geometric_progression',
        text:
            'Геометриялық прогрессияда b₁ = $first, q = $ratio. b₍$position₎ мүшесін табыңыз.',
        choices: integerChoices(term, step: ratio),
        explanation:
            'bₙ = b₁·qⁿ⁻¹. Демек, b₍$position₎ = $first·$ratio^${position - 1} = $term.',
        objective: 'Геометриялық прогрессияның n-ші мүшесін есептеу',
      );
    case 7:
      final coefficient = 2 + n % 7;
      final point = 1 + variant;
      final constant = n % 11;
      final derivative = 2 * coefficient * point;
      return QuestionBody(
        topic: 'calculus',
        subtopic: 'derivative',
        text:
            'f(x) = ${coefficient}x² + $constant функциясы берілген. f′($point) мәнін табыңыз.',
        choices: integerChoices(derivative, step: 2),
        explanation:
            'f′(x) = ${2 * coefficient}x. x = $point болғанда f′($point) = ${2 * coefficient}·$point = $derivative.',
        objective: 'Дәрежелік функцияның туындысын нүктеде есептеу',
      );
    case 8:
      final coefficient = 2 * (1 + n % 4);
      final upper = 2 + variant;
      final value = coefficient * upper * upper ~/ 2;
      return QuestionBody(
        topic: 'calculus',
        subtopic: 'integral',
        text: '∫₀^$upper ${coefficient}x dx анықталған интегралын есептеңіз.',
        choices: integerChoices(value),
        explanation:
            'Алғашқы функция: $coefficient/2·x². Шектерді қойғанда $coefficient·$upper²/2 = $value.',
        objective: 'Қарапайым анықталған интегралды есептеу',
      );
    case 9:
      final a = 2 + n % 5;
      final b = 1 + n % 8;
      final x = 2 + variant;
      final value = a * x - b;
      return QuestionBody(
        topic: 'modelling_analysis',
        subtopic: 'functions',
        text: 'f(x) = ${a}x − $b болса, f($x) мәнін табыңыз.',
        choices: integerChoices(value),
        explanation: 'x орнына $x қоямыз: f($x) = $a·$x − $b = $value.',
        objective: 'Функцияның берілген нүктедегі мәнін есептеу',
      );
    case 10:
      final x = 2 + variant;
      final y = 3 + n % 7;
      final sum = x + y;
      final diff = x - y;
      return QuestionBody(
        topic: 'equation_systems',
        subtopic: 'linear_systems',
        text: 'x + y = $sum және x − y = $diff жүйесінің x мәнін табыңыз.',
        choices: integerChoices(x),
        explanation:
            'Екі теңдеуді қосамыз: 2x = ${sum + diff}. Сондықтан x = $x.',
        objective: 'Екі айнымалысы бар сызықтық теңдеулер жүйесін шешу',
      );
    case 11:
      final boundary = -5 + variant;
      final smallest = boundary + 1;
      return QuestionBody(
        topic: 'inequalities',
        subtopic: 'linear',
        text:
            'x > $boundary теңсіздігін қанағаттандыратын ең кіші бүтін санды табыңыз.',
        choices: integerChoices(smallest),
        explanation:
            'x саны $boundary-дан қатаң үлкен болуы керек. Одан кейінгі ең кіші бүтін сан — $smallest.',
        objective: 'Сызықтық теңсіздіктің бүтін шешімін анықтау',
      );
    case 12:
      final base = 5 + variant;
      final height = 4 + 2 * (n % 6);
      final area = base * height ~/ 2;
      return QuestionBody(
        topic: 'planimetry',
        subtopic: 'triangle_area',
        text:
            'Үшбұрыштың табаны $base см, осы табанға түсірілген биіктігі $height см. Ауданын табыңыз.',
        choices: integerChoices(area),
        explanation: 'Үшбұрыш ауданы S = ah/2 = $base·$height/2 = $area см².',
        objective: 'Үшбұрыштың ауданын табан мен биіктік арқылы есептеу',
      );
    case 13:
      final k = 1 + variant;
      final a = 3 * k;
      final b = 4 * k;
      final c = 5 * k;
      return QuestionBody(
        topic: 'planimetry',
        subtopic: 'metric_relations',
        text:
            'Катеттері $a см және $b см болатын тікбұрышты үшбұрыштың гипотенузасын табыңыз.',
        choices: integerChoices(c, step: k),
        explanation:
            'Пифагор теоремасы бойынша c = √($a² + $b²) = √${a * a + b * b} = $c см.',
        objective: 'Пифагор теоремасын қолдану',
      );
    case 14:
      final radius = 2 + variant;
      final coefficient = radius * radius;
      return QuestionBody(
        topic: 'planimetry',
        subtopic: 'circle',
        text:
            'Радиусы $radius см болатын дөңгелектің ауданын π арқылы өрнектеңіз.',
        choices: singleChoices('$coefficientπ см²', [
          '${coefficient - 1}π см²',
          '${coefficient + 1}π см²',
          '${2 * coefficient}π см²',
          '${2 * coefficient + radius}π см²',
        ]),
        explanation:
            'Дөңгелек ауданы S = πr². r = $radius болғанда S = π·$radius² = $coefficientπ см².',
        objective: 'Дөңгелектің ауданын есептеу',
      );
    case 15:
      final a = 2 + n % 6;
      final b = 3 + n % 7;
      final h = 4 + variant;
      final volume = a * b * h;
      return QuestionBody(
        topic: 'stereometry',
        subtopic: 'prism_volume',
        text:
            'Тікбұрышты параллелепипедтің өлшемдері $a см, $b см және $h см. Көлемін табыңыз.',
        choices: integerChoices(volume, step: a),
        explanation:
            'Көлем үш өлшемнің көбейтіндісіне тең: V = abh = $a·$b·$h = $volume см³.',
        objective: 'Тікбұрышты параллелепипедтің көлемін есептеу',
      );
    case 16:
      final a1 = 1 + variant;
      final a2 = 2 + n % 5;
      final b1 = 3 + n % 4;
      final b2 = -2 - n % 4;
      final dot = a1 * b1 + a2 * b2;
      return QuestionBody(
        topic: 'spatial_vectors',
        subtopic: 'dot_product',
        text:
            'a⃗ = ($a1; $a2) және b⃗ = ($b1; $b2) векторларының скаляр көбейтіндісін табыңыз.',
        choices: integerChoices(dot),
        explanation:
            'Скаляр көбейтінді сәйкес координаталардың көбейтінділерін қосу арқылы табылады: a⃗·b⃗ = ${a1 * b1} + (${a2 * b2}) = $dot.',
        objective:
            'Векторлардың скаляр көбейтіндісін координаталар арқылы есептеу',
      );
    default:
      final total = 6 + variant;
      final choose = total * (total - 1) ~/ 2;
      return QuestionBody(
        topic: 'combinatorics',
        subtopic: 'combinatorial_model',
        text:
            '$total оқушының ішінен екі оқушыдан тұратын топты неше тәсілмен таңдауға болады?',
        choices: integerChoices(choose, step: total - 1),
        explanation:
            'Рет маңызды емес: C($total,2) = $total·${total - 1}/2 = $choose.',
        objective: 'Комбинаторикалық модель арқылы таңдау санын есептеу',
      );
  }
}

QuestionBody _context(int n, String difficulty) {
  final variant = (n - 1) ~/ 40;
  switch (n % 5) {
    case 0:
      final length = 18 + variant;
      final width = 10 + n % 12;
      final gate = 3 + n % 4;
      final fence = 2 * (length + width) - gate;
      return QuestionBody(
        topic: 'planimetry',
        subtopic: 'mathematical_modelling',
        context:
            'Мектеп ауласындағы тік төртбұрышты спорт алаңының ұзындығы $length м, ені $width м. Кіреберіс үшін ені $gate м болатын бөлік қоршаусыз қалады. Қалған шекара толық қоршалады.',
        text: 'Қажет қоршаудың жалпы ұзындығын табыңыз.',
        choices: integerChoices(fence),
        explanation:
            'Толық периметр 2·($length + $width) = ${2 * (length + width)} м. Кіреберіс $gate м болғандықтан, ${2 * (length + width)} − $gate = $fence м.',
        objective: 'Периметр формуласын практикалық модельде қолдану',
      );
    case 1:
      final speed1 = 45 + variant;
      final speed2 = 55 + n % 20;
      final hours = 2 + n % 4;
      final distance = (speed1 + speed2) * hours;
      return QuestionBody(
        topic: 'modelling_analysis',
        subtopic: 'motion_model',
        context:
            'Екі елді мекеннен бір мезетте қарама-қарсы бағытта екі көлік шықты. Біріншісінің жылдамдығы $speed1 км/сағ, екіншісінікі $speed2 км/сағ. Екеуі де жылдамдығын өзгертпейді.',
        text: '$hours сағаттан кейін олардың арақашықтығы қанша болады?',
        choices: integerChoices(distance, step: hours),
        explanation:
            'Қарама-қарсы бағытта алыстау жылдамдығы $speed1 + $speed2 = ${speed1 + speed2} км/сағ. $hours сағатта $distance км.',
        objective: 'Қозғалыс есебін сызықтық модельмен шешу',
      );
    case 2:
      final radius = 2 + n % 7;
      final height = 5 + variant;
      final coefficient = radius * radius * height;
      return QuestionBody(
        topic: 'stereometry',
        subtopic: 'cylinder_volume',
        context:
            'Зертханада радиусы $radius см және биіктігі $height см болатын цилиндр пішінді ыдыс қолданылады. Ыдыстың қабырғасының қалыңдығы есепке алынбайды.',
        text: 'Ыдыс көлемін π арқылы өрнектеңіз.',
        choices: singleChoices('$coefficientπ см³', [
          '${coefficient - radius}π см³',
          '${coefficient + radius}π см³',
          '${2 * coefficient}π см³',
          '${radius * height}π см³',
        ]),
        explanation:
            'Цилиндр көлемі V = πr²h = π·$radius²·$height = $coefficientπ см³.',
        objective: 'Цилиндр көлемін практикалық жағдайда есептеу',
      );
    case 3:
      final fixed = 120000 + n * 100;
      final perUnit = 2500 + (n % 8) * 100;
      final units = 40 + n % 20;
      final revenue = fixed + perUnit * units;
      return QuestionBody(
        topic: 'modelling_analysis',
        subtopic: 'linear_model',
        context:
            'Оқу орталығының айлық табысы тұрақты $fixed теңгеден және әр сатылған пакетке $perUnit теңгеден құралады. Бір айда $units пакет сатылды.',
        text: 'Орталықтың осы айдағы жалпы табысын табыңыз.',
        choices: integerChoices(revenue, step: perUnit),
        explanation:
            'Сызықтық модель: R = $fixed + $perUnit·$units = $revenue теңге.',
        objective: 'Сызықтық функцияны қаржылық модельде қолдану',
      );
    default:
      final first = 20 + variant;
      final rate = 3 + n % 5;
      final day = 6 + n % 6;
      final result = first + (day - 1) * rate;
      return QuestionBody(
        topic: 'sequences',
        subtopic: 'arithmetic_progression',
        context:
            'Оқушы дайындықтың бірінші күні $first есеп шығарды. Ол күн сайын алдыңғы күннен $rate есеп артық шығаруды жоспарлады. Жоспар өзгермейді.',
        text: '$day-күні оқушы неше есеп шығарады?',
        choices: integerChoices(result, step: rate),
        explanation:
            'Күндік сандар арифметикалық прогрессия құрайды: a₍$day₎ = $first + ${day - 1}·$rate = $result.',
        objective: 'Арифметикалық прогрессияны күнделікті жоспарға қолдану',
      );
  }
}

QuestionBody _multiple(int n) {
  final variant = (n - 1) ~/ 40;
  final trigCoefficient = 1 + variant;
  final angle = trigCoefficient == 1 ? 'x' : '${trigCoefficient}x';
  switch (n % 5) {
    case 0:
      final r1 = 2 + variant;
      final r2 = -(2 + (n ~/ 2) % 6);
      final sum = r1 + r2;
      final product = r1 * r2;
      return QuestionBody(
        topic: 'equations',
        subtopic: 'quadratic',
        text:
            'x² ${sum < 0 ? '+' : '−'} ${sum.abs()}x ${product < 0 ? '−' : '+'} ${product.abs()} = 0 теңдеуінің екі түбірін таңдаңыз.',
        choices: multipleChoices(correct: [
          '$r1',
          '$r2'
        ], distractors: [
          '${r1 + 1}',
          '${r2 - 1}',
          '${-product}',
        ]),
        explanation:
            'Көпмүше (x − $r1)(x ${r2 < 0 ? '+' : '−'} ${r2.abs()}) түріне жіктеледі. Сондықтан түбірлері $r1 және $r2.',
        objective: 'Квадрат теңдеудің екі түбірін анықтау',
      );
    case 1:
      final a = 2 + n % 5;
      final b = 1 + n % 7;
      final x1 = 1 + variant;
      final x2 = x1 + 2;
      final y1 = a * x1 + b;
      final y2 = a * x2 + b;
      return QuestionBody(
        topic: 'modelling_analysis',
        subtopic: 'functions',
        text:
            'y = ${a}x + $b функциясының графигіне тиесілі екі нүктені таңдаңыз.',
        choices: multipleChoices(correct: [
          '($x1; $y1)',
          '($x2; $y2)',
        ], distractors: [
          '($x1; ${y1 + 1})',
          '(${x2 + 1}; $y2)',
          '(0; ${b + 1})',
        ]),
        explanation:
            'Нүктенің координаталарын y = ${a}x + $b теңдеуіне қойғанда ($x1; $y1) және ($x2; $y2) теңдікті қанағаттандырады.',
        objective: 'Нүктенің функция графигіне тиістілігін тексеру',
      );
    case 2:
      return QuestionBody(
        topic: 'trigonometry',
        subtopic: 'trigonometry',
        text:
            'Барлық x үшін дұрыс болатын екі тригонометриялық теңдікті таңдаңыз.',
        choices: multipleChoices(correct: [
          'sin²($angle) + cos²($angle) = 1',
          'tan($angle) = sin($angle) / cos($angle) (cos($angle) ≠ 0)',
        ], distractors: const [
          'sin x + cos x = 1',
          'cos 2x = 2sin x',
          'tan x = cos x / sin x',
        ]),
        explanation:
            'Негізгі тригонометриялық тепе-теңдік sin²x + cos²x = 1, ал тангенс cos x нөл емес кезде sin x/cos x қатынасына тең.',
        objective: 'Негізгі тригонометриялық тепе-теңдіктерді тану',
      );
    case 3:
      final boundary = 2 + variant;
      return QuestionBody(
        topic: 'inequalities',
        subtopic: 'quadratic',
        text:
            'x² < ${boundary * boundary} теңсіздігін қанағаттандыратын екі санды таңдаңыз.',
        choices: multipleChoices(correct: [
          '${boundary - 1}',
          '${-(boundary - 1)}',
        ], distractors: [
          '$boundary',
          '${-boundary}',
          '${boundary + 1}',
        ]),
        explanation:
            'x² < ${boundary * boundary} шарты −$boundary < x < $boundary аралығына тең. ±${boundary - 1} осы аралықта, ал ±$boundary шекарада жатады.',
        objective: 'Квадрат теңсіздіктің шешімдерін тексеру',
      );
    default:
      final first = 2 + variant;
      final d = 3 + n % 6;
      final second = first + d;
      final fourth = first + 3 * d;
      return QuestionBody(
        topic: 'sequences',
        subtopic: 'arithmetic_progression',
        text:
            'a₁ = $first және d = $d арифметикалық прогрессиясына тиесілі екі мүшені таңдаңыз.',
        choices: multipleChoices(correct: [
          '$second',
          '$fourth',
        ], distractors: [
          '${second + 1}',
          '${fourth - 1}',
          '${first - d}',
        ]),
        explanation:
            'Прогрессия мүшелері $first, $second, ${first + 2 * d}, $fourth, ... түрінде жүреді. Сондықтан $second және $fourth дұрыс.',
        objective: 'Арифметикалық прогрессия мүшелерін тану',
      );
  }
}

QuestionBody _matching(int n) {
  final variant = (n - 1) ~/ 40;
  switch (n % 5) {
    case 0:
      final power = 2 + variant;
      return QuestionBody(
        topic: 'calculus',
        subtopic: 'derivative',
        text:
            'Функцияларды туындыларымен сәйкестендіретін екі дұрыс жұпты таңдаңыз: 1) x^$power; 2) sin x.',
        choices: multipleChoices(correct: [
          '1 — ${power}x^${power - 1}',
          '2 — cos x',
        ], distractors: [
          '1 — x^${power + 1}',
          '2 — −sin x',
          '1 — $power·x^$power',
        ]),
        matches: {'1': 'x^$power', '2': 'sin x'},
        explanation:
            '(x^$power)′ = ${power}x^${power - 1}, ал (sin x)′ = cos x.',
        objective: 'Функцияларды туындыларымен сәйкестендіру',
      );
    case 1:
      final x1 = 3 + variant;
      final x2 = 5 + n % 8;
      final b1 = 2 + n % 4;
      final a2 = 2 + n % 3;
      final c2 = a2 * x2;
      return QuestionBody(
        topic: 'equations',
        subtopic: 'linear',
        text:
            'Теңдеулерді шешімдерімен сәйкестендіретін екі дұрыс жұпты таңдаңыз: 1) x − $b1 = ${x1 - b1}; 2) ${a2}x = $c2.',
        choices: multipleChoices(correct: [
          '1 — $x1',
          '2 — $x2',
        ], distractors: [
          '1 — ${x1 - 1}',
          '2 — ${x2 + 1}',
          '1 — ${x1 + b1}',
        ]),
        matches: {'1': 'x − $b1 = ${x1 - b1}', '2': '${a2}x = $c2'},
        explanation:
            'Бірінші теңдеуге $b1 қосқанда x = $x1; екінші теңдеуді $a2-ге бөлгенде x = $x2.',
        objective: 'Теңдеулерді олардың шешімдерімен сәйкестендіру',
      );
    case 2:
      final base = 4 + 2 * variant;
      final height = 3 + variant % 5;
      final triangleArea = base * height ~/ 2;
      final radius = 2 + variant % 8;
      final circleCoefficient = radius * radius;
      return QuestionBody(
        topic: 'planimetry',
        subtopic: 'area_formulas',
        text:
            'Фигураларды аудандарымен сәйкестендіретін екі дұрыс жұпты таңдаңыз: 1) табаны $base см, биіктігі $height см үшбұрыш; 2) радиусы $radius см дөңгелек.',
        choices: multipleChoices(correct: [
          '1 — $triangleArea см²',
          '2 — $circleCoefficientπ см²',
        ], distractors: [
          '1 — ${triangleArea + base} см²',
          '2 — ${circleCoefficient + 1}π см²',
          '1 — ${base * height} см²',
        ]),
        matches: {
          '1': 'табаны $base см, биіктігі $height см үшбұрыш',
          '2': 'радиусы $radius см дөңгелек',
        },
        explanation:
            'Үшбұрыш ауданы $base·$height/2 = $triangleArea см², ал дөңгелек ауданы π·$radius² = $circleCoefficientπ см².',
        objective: 'Жазық фигураларды аудан формулаларымен сәйкестендіру',
      );
    case 3:
      final first = 2 + variant;
      final d = 2 + n % 5;
      final third = first + 2 * d;
      final fifth = first + 4 * d;
      return QuestionBody(
        topic: 'sequences',
        subtopic: 'arithmetic_progression',
        text:
            'Прогрессия мүшелерін мәндерімен сәйкестендіретін екі дұрыс жұпты таңдаңыз: a₁ = $first, d = $d; 1) a₃; 2) a₅.',
        choices: multipleChoices(correct: [
          '1 — $third',
          '2 — $fifth',
        ], distractors: [
          '1 — ${third + d}',
          '2 — ${fifth - d}',
          '1 — ${third - d}',
        ]),
        matches: const {'1': 'a₃', '2': 'a₅'},
        explanation: 'a₃ = a₁ + 2d = $third, ал a₅ = a₁ + 4d = $fifth.',
        objective: 'Прогрессия индекстерін мүшелер мәнімен сәйкестендіру',
      );
    default:
      final a = 2 + variant;
      final b = 1 + n % 6;
      return QuestionBody(
        topic: 'modelling_analysis',
        subtopic: 'functions',
        text:
            'Функцияларды мәндерімен сәйкестендіретін екі дұрыс жұпты таңдаңыз: 1) f(x) = ${a}x + $b; 2) g(x) = x². x = 2.',
        choices: multipleChoices(correct: [
          '1 — ${2 * a + b}',
          '2 — 4',
        ], distractors: [
          '1 — ${2 * a + b + 1}',
          '2 — 2',
          '1 — ${2 * a + b - 1}',
        ]),
        matches: {'1': 'f(2)', '2': 'g(2)'},
        explanation:
            'x = 2 мәнін әр функцияға жеке қоямыз: f(2) = $a·2 + $b = ${2 * a + b}; g(2) = 2² = 4. Осыдан екі дұрыс сәйкестік шығады.',
        objective: 'Функцияларды берілген нүктедегі мәндерімен сәйкестендіру',
      );
  }
}
