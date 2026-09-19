import 'generator_core.dart';

QuestionBody generateInformatics(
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
      final value = 18 + variant;
      final binary = value.toRadixString(2);
      return QuestionBody(
        topic: 'information_processes',
        subtopic: 'number_systems',
        text: '$value₁₀ санының екілік санау жүйесіндегі жазылуын табыңыз.',
        choices: singleChoices(binary, [
          (value + 1).toRadixString(2),
          (value - 1).toRadixString(2),
          value.toRadixString(8),
          '${binary}0',
        ]),
        explanation:
            '$value санын 2-ге қалдықпен бөле отырып, қалдықтарды кері ретпен оқимыз. Нәтиже: $binary₂.',
        objective: 'Ондық санды екілік санау жүйесіне түрлендіру',
      );
    case 1:
      final decimal = 12 + variant;
      final binary = decimal.toRadixString(2);
      return QuestionBody(
        topic: 'information_processes',
        subtopic: 'number_systems',
        text: '$binary₂ санының ондық мәнін анықтаңыз.',
        choices: integerChoices(decimal),
        explanation:
            '$binary₂ санының разрядтары екіліктің дәрежелеріне көбейтіледі. Қосындысы $decimal-ге тең.',
        objective: 'Екілік санды ондық санау жүйесіне түрлендіру',
      );
    case 2:
      final bitsPerSymbol = 5 + n % 4;
      final symbols = 20 + variant;
      final bits = bitsPerSymbol * symbols;
      return QuestionBody(
        topic: 'information_processes',
        subtopic: 'information_measurement',
        text:
            'Бір символ $bitsPerSymbol битпен кодталады. $symbols символдан тұратын хабардың ақпараттық көлемін табыңыз.',
        choices: integerChoices(bits, step: bitsPerSymbol),
        explanation:
            'Ақпарат көлемі бір символдың көлемі мен символдар санының көбейтіндісі: $bitsPerSymbol·$symbols = $bits бит.',
        objective: 'Мәтіндік ақпараттың көлемін есептеу',
      );
    case 3:
      final left = 4 + variant;
      final right = 3 + variant % 5;
      final divisor = 2 + variant % 4;
      final p = left > right;
      final q = left % divisor == 0;
      final result = (p && !q) || (!p && q);
      return QuestionBody(
        topic: 'information_processes',
        subtopic: 'computer_logic',
        text:
            'p = ($left > $right), q = ($left саны $divisor-ге қалдықсыз бөлінеді) болғанда (p AND NOT q) OR (NOT p AND q) өрнегінің мәнін табыңыз.',
        choices: singleChoices(result ? '1' : '0', [
          result ? '0' : '1',
          'p',
          'q',
          'Анықталмайды',
        ]),
        explanation:
            'Бұл өрнек p мен q мәндері әртүрлі болғанда ғана 1 береді. Берілген мәндерді қойғанда нәтиже ${result ? 1 : 0}.',
        objective: 'Логикалық амалдардың нәтижесін есептеу',
      );
    case 4:
      final start = 1 + variant;
      final end = start + 4 + n % 5;
      final sum = List.generate(end - start, (index) => start + index)
          .fold<int>(0, (a, b) => a + b);
      return QuestionBody(
        topic: 'computational_thinking',
        subtopic: 'python_loops',
        text: 'Код орындалғанда экранға қандай сан шығады?',
        code: 's = 0\nfor i in range($start, $end):\n    s += i\nprint(s)',
        choices: integerChoices(sum),
        explanation:
            'range($start, $end) $start-ден ${end - 1}-ге дейінгі сандарды береді. Олардың қосындысы $sum.',
        objective: 'Python циклінің орындалуын қадамдап талдау',
      );
    case 5:
      final value = 12 + variant;
      final threshold = 20 + n % 15;
      final output = value >= threshold ? value - threshold : threshold - value;
      return QuestionBody(
        topic: 'computational_thinking',
        subtopic: 'python_branching',
        text: 'Бағдарлама нәтижесін анықтаңыз.',
        code:
            'x = $value\nif x >= $threshold:\n    print(x - $threshold)\nelse:\n    print($threshold - x)',
        choices: integerChoices(output),
        explanation:
            '$value ${value >= threshold ? 'саны $threshold-дан кем емес, сондықтан бірінші тармақ орындалады' : 'саны $threshold-дан кіші, сондықтан else тармағы орындалады'}. Экранға $output шығады.',
        objective: 'Шартты оператор тармағын анықтау',
      );
    case 6:
      final a = 2 + variant;
      final values = [a, a + 3, a * 2, a + 7, a - 1];
      final index = n % values.length;
      final answer = values[index];
      return QuestionBody(
        topic: 'computational_thinking',
        subtopic: 'python_lists',
        text: 'Кодтың нәтижесін табыңыз.',
        code: 'data = ${values.toString()}\nprint(data[$index])',
        choices: integerChoices(answer),
        explanation:
            'Python тізіміндегі индекстеу 0-ден басталады. $index индексінде $answer мәні орналасқан.',
        objective: 'Python тізімінің элементіне индекс арқылы қол жеткізу',
      );
    case 7:
      final word = '${[
        'algorithm',
        'database',
        'network',
        'python'
      ][n % 4]}${variant + 1}';
      final start = 1 + n % 2;
      final end = start + 3;
      final answer = word.substring(start, end);
      return QuestionBody(
        topic: 'computational_thinking',
        subtopic: 'strings',
        text: 'Код экранға қандай мәтін шығарады?',
        code: "text = '$word'\nprint(text[$start:$end])",
        choices: singleChoices(answer, [
          word.substring(0, 3),
          word.substring(start, end + 1),
          word.substring(start + 1, end + 1),
          '$start:$end',
        ]),
        explanation:
            'Кесінді $start индексінен басталып, $end индексіне дейін барады, бірақ $end индексіндегі таңба алынбайды. Нәтиже — "$answer".',
        objective: 'Python жолдарының кесіндісін анықтау',
      );
    case 8:
      final multiplier = 2 + n % 5;
      final argument = 3 + variant;
      final result = multiplier * argument + 1;
      return QuestionBody(
        topic: 'computational_thinking',
        subtopic: 'functions',
        text: 'Функция шақырылғаннан кейінгі нәтижені табыңыз.',
        code:
            'def calc(x):\n    return $multiplier * x + 1\n\nprint(calc($argument))',
        choices: integerChoices(result),
        explanation:
            'Функциядағы x орнына $argument қойылады: $multiplier·$argument + 1 = $result.',
        objective: 'Функция параметрі мен қайтарылатын мәнді талдау',
      );
    case 9:
      final values = [7 + variant, 2 + n % 4, 9 + n % 6, 4 + n % 3];
      final sorted = [...values]..sort();
      final answer = sorted[1];
      return QuestionBody(
        topic: 'computational_thinking',
        subtopic: 'sorting',
        text:
            '${values.join(', ')} сандары өсу ретімен сұрыпталды. Сұрыпталған тізімнің екінші элементін табыңыз.',
        choices: integerChoices(answer),
        explanation:
            'Өсу ретімен сұрыпталған тізім: ${sorted.join(', ')}. Оның екінші элементі — $answer.',
        objective: 'Сұрыптау нәтижесін талдау',
      );
    case 10:
      final threshold = 60 + variant;
      return QuestionBody(
        topic: 'information_systems',
        subtopic: 'sql',
        text:
            'students(id, name, score) кестесінен score мәні $threshold-дан кем емес жазбаларды таңдайтын сұранысты көрсетіңіз.',
        choices: singleChoices(
          'SELECT * FROM students WHERE score >= $threshold;',
          [
            'SELECT score >= $threshold FROM students;',
            'UPDATE students SET score >= $threshold;',
            'SELECT * FROM students ORDER BY score >= $threshold;',
            'DELETE FROM students WHERE score >= $threshold;',
          ],
        ),
        explanation:
            'SELECT жазбаларды оқиды, ал WHERE score >= $threshold шарты қажетті жолдарды сүзеді.',
        objective: 'SQL SELECT және WHERE операторларын қолдану',
      );
    case 11:
      return QuestionBody(
        topic: 'information_systems',
        subtopic: 'relational_databases',
        text:
            'students_archive_${variant + 1} кестесінде әр жазбаны бірмәнді анықтайтын өрісті таңдаңыз.',
        choices: singleChoices('student_id — алғашқы кілт', [
          'first_name — оқушының аты',
          'class — сынып атауы',
          'city — қала атауы',
          'score — тест балы',
        ]),
        explanation:
            'Алғашқы кілттің мәні қайталанбайды және әр жазбаны бірмәнді анықтайды. Бұл талапқа student_id өрісі сәйкес.',
        objective: 'Реляциялық деректер қорындағы алғашқы кілтті анықтау',
      );
    case 12:
      final protocol = ['HTTPS', 'DNS', 'SMTP', 'FTP'][n % 4];
      final answer = switch (protocol) {
        'HTTPS' => 'Веб-деректерді шифрланған арнамен жеткізу',
        'DNS' => 'Домен атауын IP мекенжайына сәйкестендіру',
        'SMTP' => 'Электрондық поштаны серверге жіберу',
        _ => 'Файлдарды желі арқылы тасымалдау',
      };
      return QuestionBody(
        topic: 'computer_systems',
        subtopic: 'networks',
        text:
            '№${variant + 1} желілік журналда көрсетілген $protocol хаттамасының негізгі қызметін таңдаңыз.',
        choices: singleChoices(answer, [
          'Компьютердің жедел жадын басқару',
          'Графикалық кескінді сығу',
          'Процессор жиілігін өзгерту',
          'Деректер қорындағы кестені құру',
        ]),
        explanation: '$protocol желілік хаттамасының негізгі міндеті: $answer.',
        objective: 'Желілік хаттамалардың қызметін ажырату',
      );
    case 13:
      final scenario = 1000 + n;
      return QuestionBody(
        topic: 'computer_systems',
        subtopic: 'information_security',
        text:
            'Пайдаланушыға «аккаунтыңыз бұғатталады» деген хабарлама келіп, құпиясөз енгізетін сілтеме ұсынылды. Ең қауіпсіз әрекетті таңдаңыз. Оқиға коды: $scenario.',
        choices: singleChoices(
          'Сілтемені ашпай, сервистің ресми қолданбасы арқылы аккаунтты тексеру',
          [
            'Хабарламадағы сілтеме арқылы дереу кіру',
            'Құпиясөзді жауап хатпен жіберу',
            'Хабарламаны барлық таныстарға тарату',
            'Бір реттік кодты хабарлама авторына айту',
          ],
        ),
        explanation:
            'Шұғыл әрекетке итермелейтін бөгде сілтеме фишинг белгісі болуы мүмкін. Ресми қолданбаны бөлек ашып тексеру деректерді жібермейді.',
        objective: 'Фишинг белгілерін танып, қауіпсіз әрекетті таңдау',
      );
    case 14:
      final component = ['RAM', 'CPU', 'SSD', 'GPU'][n % 4];
      final answer = switch (component) {
        'RAM' => 'Орындалып жатқан бағдарламалардың деректерін уақытша сақтау',
        'CPU' => 'Командаларды орындау және есептеулер жүргізу',
        'SSD' => 'Деректерді қуат өшкенде де тұрақты сақтау',
        _ => 'Графикалық есептеулерді жылдам орындау',
      };
      return QuestionBody(
        topic: 'hardware_software',
        subtopic: 'hardware',
        text:
            '№${variant + 1} жұмыс станциясындағы $component құрылғысының негізгі қызметін анықтаңыз.',
        choices: singleChoices(answer, [
          'Желі домендерін IP мекенжайына ауыстыру',
          'Қолданушының құпиясөзін тексеру',
          'HTML бетін серверде жариялау',
          'Деректер қорында сұраныс құру',
        ]),
        explanation:
            '$component компоненті компьютерде мына қызметті атқарады: $answer.',
        objective: 'Компьютер құрылғыларының қызметін түсіндіру',
      );
    case 15:
      final tag = ['<a>', '<img>', '<h1>', '<p>'][n % 4];
      final answer = switch (tag) {
        '<a>' => 'Гиперсілтеме құру',
        '<img>' => 'Веб-бетке сурет орналастыру',
        '<h1>' => 'Бірінші деңгейлі тақырып жасау',
        _ => 'Мәтін абзацын белгілеу',
      };
      return QuestionBody(
        topic: 'information_objects',
        subtopic: 'web_design',
        text:
            'Веб-беттің №${variant + 1} фрагментіндегі $tag HTML тегінің қызметін көрсетіңіз.',
        choices: singleChoices(answer, [
          'SQL кестесін сұрыптау',
          'Python циклін бастау',
          'IP мекенжайын шифрлау',
          'Операциялық жүйені жүктеу',
        ]),
        explanation:
            '$tag тегі HTML құжатында келесі мақсатта қолданылады: $answer.',
        objective: 'Негізгі HTML тегтерінің қызметін білу',
      );
    case 16:
      final bytes = 2 + variant;
      final bits = bytes * 8;
      return QuestionBody(
        topic: 'information_processes',
        subtopic: 'information_measurement',
        text: '$bytes байтта неше бит бар?',
        choices: integerChoices(bits, step: 8),
        explanation:
            '1 байт = 8 бит. Сондықтан $bytes байт = $bytes·8 = $bits бит.',
        objective: 'Ақпарат өлшем бірліктерін түрлендіру',
      );
    default:
      final base = 2 + variant % 5;
      final exponent = 2 + variant ~/ 5;
      var result = 1;
      for (var i = 0; i < exponent; i++) {
        result *= base;
      }
      return QuestionBody(
        topic: 'computational_thinking',
        subtopic: 'python_operators',
        text: 'Python өрнегінің нәтижесін анықтаңыз.',
        code: 'print($base ** $exponent)',
        choices: integerChoices(result),
        explanation:
            '** — дәрежеге шығару операторы. $base санының $exponent-дәрежесі $result-ге тең.',
        objective: 'Python арифметикалық операторларын қолдану',
      );
  }
}

QuestionBody _context(int n, String difficulty) {
  final variant = (n - 1) ~/ 40;
  switch (n % 5) {
    case 0:
      final sizeMb = 40 + variant;
      final speed = 4 + n % 9;
      final seconds = (sizeMb * 8 / speed).ceil();
      return QuestionBody(
        topic: 'computer_systems',
        subtopic: 'networks',
        context:
            'Мектептің медиаорталығы көлемі $sizeMb МБ бейнефайлды бұлтқа жүктейді. Арнаның тұрақты жылдамдығы $speed Мбит/с. Қызметтік деректер мен жылдамдық ауытқуын есепке алмаңыз. 1 байт 8 битке тең деп алыңыз.',
        text: 'Файлды жүктеуге кететін ең аз уақытты секундпен табыңыз.',
        choices: integerChoices(seconds, step: 8),
        explanation:
            'Файл көлемі ${sizeMb * 8} Мбит. Уақыт = көлем/жылдамдық = ${sizeMb * 8}/$speed ≈ $seconds секунд.',
        objective: 'Желі жылдамдығы мен файл көлемі бойынша уақытты есептеу',
      );
    case 1:
      final threshold = 70 + variant;
      return QuestionBody(
        topic: 'information_systems',
        subtopic: 'sql',
        context:
            'Оқу орталығы results(id, student, subject, score) кестесін қолданады. Әкімші тек балы $threshold-дан жоғары жазбаларды көрсетіп, оларды score өрісі бойынша кему ретімен орналастырғысы келеді.',
        text: 'Талапқа сай SQL сұранысын таңдаңыз.',
        choices: singleChoices(
          'SELECT * FROM results WHERE score > $threshold ORDER BY score DESC;',
          [
            'SELECT * FROM results WHERE score > $threshold ORDER BY score ASC;',
            'SELECT score > $threshold FROM results DESC;',
            'UPDATE results SET score > $threshold ORDER BY score;',
            'DELETE FROM results WHERE score > $threshold;',
          ],
        ),
        explanation:
            'WHERE score > $threshold жазбаларды сүзеді, ал ORDER BY score DESC балдарды үлкеннен кішіге сұрыптайды.',
        objective: 'SQL сүзгілеу мен сұрыптауды бір сұраныста қолдану',
      );
    case 2:
      final start = 2 + variant;
      final count = 3 + n % 5;
      final result = List.generate(count, (index) => start + index)
          .where((value) => value.isEven)
          .fold<int>(0, (a, b) => a + b);
      return QuestionBody(
        topic: 'computational_thinking',
        subtopic: 'python_algorithms',
        context:
            'Бағдарлама range арқылы қатарынан $count бүтін санды қарайды. Цикл тек жұп сандарды жинақтаушы айнымалыға қосады. Бастапқы мән $start, соңғы шек ${start + count}.',
        text: 'Бағдарлама экранға не шығарады?',
        code:
            'total = 0\nfor x in range($start, ${start + count}):\n    if x % 2 == 0:\n        total += x\nprint(total)',
        choices: integerChoices(result),
        explanation:
            'Диапазондағы жұп мәндерді ғана қосамыз. Олардың қосындысы $result, сондықтан экранға $result шығады.',
        objective: 'Цикл мен шартты оператордан тұратын алгоритмді талдау',
      );
    case 3:
      final color = ['#2255AA', '#118844', '#AA3344'][n % 3];
      return QuestionBody(
        topic: 'information_objects',
        subtopic: 'web_design',
        context:
            'Оқушы №${variant + 1} веб-беттегі барлық second деңгейлі тақырыптардың түсін $color мәніне өзгерткісі келеді. HTML құжатында тақырыптар <h2> тегімен белгіленген, стиль бөлек CSS файлында жазылады.',
        text: 'Қажетті CSS ережесін таңдаңыз.',
        choices: singleChoices('h2 { color: $color; }', [
          'h2 { background: $color; }',
          '#h2 { font: $color; }',
          '<h2 color="$color">',
          'color h2 = $color;',
        ]),
        explanation:
            'CSS-те тег селекторы h2 түрінде жазылады, ал мәтін түсін color қасиеті өзгертеді: h2 { color: $color; }.',
        objective: 'CSS селекторы мен мәтін түсі қасиетін қолдану',
      );
    default:
      final attempts = 3 + variant;
      return QuestionBody(
        topic: 'computer_systems',
        subtopic: 'information_security',
        context:
            'Мектеп платформасында бір аккаунтқа қысқа уақытта $attempts сәтсіз кіру әрекеті тіркелді. Пайдаланушы бұл әрекеттерді өзі жасамағанын айтты. Аккаунтта бір құпиясөз бірнеше сервисте қолданылған.',
        text: 'Аккаунтты қорғау үшін ең дұрыс алғашқы қадамды таңдаңыз.',
        choices: singleChoices(
          'Құпиясөзді бірегей күрделі мәнге ауыстырып, екі факторлы қорғауды қосу',
          [
            'Сәтсіз әрекеттерді елемеу',
            'Қазіргі құпиясөзді сыныптастарға жіберу',
            'Екі факторлы кодты ортақ чатқа жазу',
            'Барлық құрылғыда жаңартуды өшіру',
          ],
        ),
        explanation:
            'Бөгде кіру әрекеті тіркелгенде қайта қолданылған құпиясөзді бірегей мәнге ауыстыру және 2FA қосу аккаунтты дереу күшейтеді.',
        objective: 'Аккаунт бұзылу қаупіне жауап беру шараларын таңдау',
      );
  }
}

QuestionBody _multiple(int n) {
  final variant = (n - 1) ~/ 40;
  switch (n % 5) {
    case 0:
      final suffix = variant;
      return QuestionBody(
        topic: 'computational_thinking',
        subtopic: 'python_syntax',
        text: 'Python тілінде жарамды екі айнымалы атауын таңдаңыз.',
        choices: multipleChoices(correct: [
          'student_score_$suffix',
          '_total$suffix',
        ], distractors: [
          '${suffix}score',
          'student-score',
          'class',
        ]),
        explanation:
            'Python атауы әріптен немесе төменгі сызықтан басталады және бос орын не дефис қамтымайды. class — қызметтік сөз.',
        objective: 'Python идентификаторларын синтаксис бойынша тексеру',
      );
    case 1:
      return QuestionBody(
        topic: 'computer_systems',
        subtopic: 'information_security',
        text:
            '№${variant + 1} оқу аккаунтының қауіпсіздігін күшейтетін екі әрекетті таңдаңыз.',
        choices: multipleChoices(correct: const [
          'Әр сервиске бірегей құпиясөз пайдалану',
          'Екі факторлы аутентификацияны қосу',
        ], distractors: const [
          'Құпиясөзді достармен бөлісу',
          'Күмәнді сілтемеге құпиясөз енгізу',
          'Жаңартуларды тұрақты түрде өшіру',
        ]),
        explanation:
            'Бірегей құпиясөз бір сервистегі ағып кетудің таралуын шектейді, ал 2FA екінші тексеру факторын қосады.',
        objective: 'Ақпараттық қауіпсіздік шараларын бағалау',
      );
    case 2:
      return QuestionBody(
        topic: 'information_systems',
        subtopic: 'sql',
        text:
            'results_${variant + 1} деректер жиынымен жұмыс істегенде SQL сұранысының нәтижесін шектейтін екі конструкцияны таңдаңыз.',
        choices: multipleChoices(correct: const [
          'WHERE — жолдарды шарт бойынша сүзеді',
          'HAVING — топтарды шарт бойынша сүзеді',
        ], distractors: const [
          'FROM — нәтижені кему ретімен сұрыптайды',
          'SELECT — кестені міндетті түрде жояды',
          'ORDER BY — жолдардың мәнін жаңартады',
        ]),
        explanation:
            'WHERE жеке жолдарға, HAVING топтастырылған нәтижеге шарт қолданады. Қалған сипаттамалар тиісті операторлардың қызметіне сәйкес емес.',
        objective: 'SQL операторларының қызметін салыстыру',
      );
    case 3:
      final left = 5 + variant;
      final divisor = 2 + variant % 5;
      final p = left.isEven;
      final q = left % divisor == 0;
      return QuestionBody(
        topic: 'information_processes',
        subtopic: 'computer_logic',
        text:
            'p = ($left саны жұп), q = ($left саны $divisor-ге қалдықсыз бөлінеді) болғанда ақиқат болатын екі тұжырымды таңдаңыз.',
        choices: multipleChoices(correct: [
          'p OR q = ${(p || q) ? 1 : 0}',
          'NOT p = ${p ? 0 : 1}',
        ], distractors: [
          'p AND q = ${(p && q) ? 0 : 1}',
          'NOT q = ${q ? 1 : 0}',
          'p XOR q = ${(p != q) ? 0 : 1}',
        ]),
        explanation:
            'Берілген p және q мәндерін әр өрнекке тікелей қойып тексергенде OR және NOT p туралы көрсетілген екі теңдік дұрыс шығады.',
        objective: 'Логикалық өрнектердің ақиқат мәндерін салыстыру',
      );
    default:
      return QuestionBody(
        topic: 'hardware_software',
        subtopic: 'software',
        text:
            '№${variant + 1} компьютердің жүйелік программалық қамтамасыз етуіне жататын екі нысанды таңдаңыз.',
        choices: multipleChoices(correct: const [
          'Операциялық жүйе',
          'Құрылғы драйвері',
        ], distractors: const [
          'Мәтіндік құжат',
          'Пайдаланушының фотосуреті',
          'Электрондық кестедегі дерек',
        ]),
        explanation:
            'Операциялық жүйе компьютер ресурстарын басқарады, ал драйвер құрылғымен байланысты қамтамасыз етеді; екеуі де жүйелік БҚ.',
        objective: 'Жүйелік және қолданбалы объектілерді ажырату',
      );
  }
}

QuestionBody _matching(int n) {
  final variant = (n - 1) ~/ 40;
  switch (n % 5) {
    case 0:
      return QuestionBody(
        topic: 'computer_systems',
        subtopic: 'networks',
        text:
            '№${variant + 1} желі жоспары үшін хаттамаларды қызметтерімен сәйкестендіретін екі дұрыс жұпты таңдаңыз: 1) DNS; 2) HTTPS.',
        choices: multipleChoices(correct: const [
          '1 — домен атауын IP мекенжайына сәйкестендіру',
          '2 — веб-деректерді шифрланған арнамен жеткізу',
        ], distractors: const [
          '1 — электрондық хатты серверге жіберу',
          '2 — файлды архивтеу',
          '1 — процессор командаларын орындау',
        ]),
        matches: const {'1': 'DNS қызметі', '2': 'HTTPS қызметі'},
        explanation:
            'DNS домен атауын IP мекенжайымен байланыстырады, ал HTTPS веб-трафикті TLS арқылы қорғайды.',
        objective: 'Желілік хаттамаларды қызметімен сәйкестендіру',
      );
    case 1:
      return QuestionBody(
        topic: 'information_systems',
        subtopic: 'sql',
        text:
            '№${variant + 1} есеп үшін SQL агрегаттық функцияларын нәтижесімен сәйкестендіретін екі дұрыс жұпты таңдаңыз: 1) COUNT(*); 2) AVG(score).',
        choices: multipleChoices(correct: const [
          '1 — жолдар санын есептейді',
          '2 — score өрісінің орташа мәнін есептейді',
        ], distractors: const [
          '1 — кестені жояды',
          '2 — score өрісін мәтінге айналдырады',
          '1 — жолдарды әліпби ретімен сұрыптайды',
        ]),
        matches: const {'1': 'COUNT(*)', '2': 'AVG(score)'},
        explanation:
            'COUNT(*) нәтижедегі жолдар санын, ал AVG(score) сандық score мәндерінің арифметикалық ортасын қайтарады.',
        objective: 'SQL агрегаттық функцияларын нәтижесімен сәйкестендіру',
      );
    case 2:
      return QuestionBody(
        topic: 'information_objects',
        subtopic: 'web_design',
        text:
            '№${variant + 1} веб-бет үшін HTML тегтерін қызметімен сәйкестендіретін екі дұрыс жұпты таңдаңыз: 1) <a>; 2) <img>.',
        choices: multipleChoices(correct: const [
          '1 — гиперсілтеме құрады',
          '2 — суретті веб-бетке орналастырады',
        ], distractors: const [
          '1 — кестедегі жолды жояды',
          '2 — Python функциясын шақырады',
          '1 — мәтін түсін міндетті түрде қызыл етеді',
        ]),
        matches: const {'1': '<a>', '2': '<img>'},
        explanation:
            '<a> тегі href арқылы гиперсілтеме жасайды, ал <img> тегі src арқылы кескінді көрсетеді.',
        objective: 'HTML тегтерін қызметімен сәйкестендіру',
      );
    case 3:
      final a = 10 + variant;
      final b = 40 + variant;
      return QuestionBody(
        topic: 'information_processes',
        subtopic: 'number_systems',
        text:
            'Ондық сандарды екілік жазылуымен сәйкестендіретін екі дұрыс жұпты таңдаңыз: 1) $a; 2) $b.',
        choices: multipleChoices(correct: [
          '1 — ${a.toRadixString(2)}₂',
          '2 — ${b.toRadixString(2)}₂',
        ], distractors: [
          '1 — ${(a + 1).toRadixString(2)}₂',
          '2 — ${(b - 1).toRadixString(2)}₂',
          '1 — ${a.toRadixString(8)}₂',
        ]),
        matches: {'1': '$a₁₀', '2': '$b₁₀'},
        explanation:
            '$a₁₀ = ${a.toRadixString(2)}₂ және $b₁₀ = ${b.toRadixString(2)}₂. Түрлендіру 2-ге қалдықпен бөлу арқылы тексеріледі.',
        objective: 'Санау жүйелеріндегі мәндерді сәйкестендіру',
      );
    default:
      final x = 3 + variant;
      return QuestionBody(
        topic: 'computational_thinking',
        subtopic: 'python_functions',
        text:
            'Python өрнектерін нәтижелерімен сәйкестендіретін екі дұрыс жұпты таңдаңыз: 1) len("code"); 2) $x ** 2.',
        choices: multipleChoices(correct: [
          '1 — 4',
          '2 — ${x * x}',
        ], distractors: [
          '1 — 3',
          '2 — ${x * 2}',
          '1 — 5',
        ]),
        matches: {'1': 'len("code")', '2': '$x ** 2'},
        explanation:
            '"code" жолында 4 таңба бар, ал ** операторы дәрежеге шығарады: $x² = ${x * x}.',
        objective: 'Python өрнектерін нәтижелерімен сәйкестендіру',
      );
  }
}
