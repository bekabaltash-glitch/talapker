import 'generator_core.dart';

QuestionBody generateMathLiteracy(int n, String difficulty) {
  final variant = (n - 1) ~/ 12;
  switch ((n - 1) % 12) {
    case 0:
      final price = 1800 + n * 100;
      final discount = [5, 10, 20, 25][n % 4];
      final result = price * (100 - discount) ~/ 100;
      return QuestionBody(
        topic: 'quantitative_reasoning',
        subtopic: 'percentages',
        text:
            'Бағасы $price теңге болатын оқу құралына $discount% жеңілдік жасалды. Сатып алушы қанша теңге төлейді?',
        choices: integerChoices(result, step: price ~/ 100),
        explanation:
            'Төленетін үлес: 100% − $discount% = ${100 - discount}%. Сондықтан $price · ${100 - discount}/100 = $result теңге.',
        objective: 'Пайыздық өзгерісті күнделікті жағдайда есептеу',
      );
    case 1:
      final portions = 3 + variant % 5;
      final flourPerPortion = 120 + variant * 5;
      final total = portions * flourPerPortion;
      return QuestionBody(
        topic: 'quantitative_reasoning',
        subtopic: 'ratios',
        text:
            'Бір бәлішке $flourPerPortion г ұн қажет. Осындай $portions бәліш дайындау үшін неше грамм ұн керек?',
        choices: integerChoices(total, step: flourPerPortion),
        explanation:
            'Бір бәлішке кететін ұн мөлшерін бәліш санына көбейтеміз: $flourPerPortion · $portions = $total г.',
        objective: 'Тура пропорционал шамаларды қолдану',
      );
    case 2:
      final speed = 45 + variant * 2;
      final time = 2 + variant % 4;
      final distance = speed * time;
      return QuestionBody(
        topic: 'change_dependencies',
        subtopic: 'dependent_quantities',
        text:
            'Автобус $speed км/сағ тұрақты жылдамдықпен $time сағат жүрді. Ол қанша километр жол жүрді?',
        choices: integerChoices(distance, step: speed),
        explanation:
            'Қашықтық жылдамдық пен уақыттың көбейтіндісіне тең: S = vt = $speed · $time = $distance км.',
        objective: 'Жылдамдық, уақыт және қашықтық байланысын пайдалану',
      );
    case 3:
      final base = 10 + variant;
      final values = [base - 3, base, base + 3, base + 4];
      final sum = values.reduce((a, b) => a + b);
      final mean = sum / values.length;
      return QuestionBody(
        topic: 'uncertainty',
        subtopic: 'mean',
        text: '${values.join(', ')} сандарының арифметикалық ортасын табыңыз.',
        choices: decimalChoices(mean, step: .5),
        explanation:
            'Сандардың қосындысы $sum. Олардың саны ${values.length}, сондықтан орташа мән $sum/${values.length} = ${mean.toStringAsFixed(2).replaceAll('.', ',')}.',
        objective: 'Деректер қатарының арифметикалық ортасын есептеу',
      );
    case 4:
      final middle = 12 + variant;
      final values = [middle + 7, middle - 5, middle, middle + 2, middle - 2];
      return QuestionBody(
        topic: 'uncertainty',
        subtopic: 'median',
        text: '${values.join(', ')} деректер қатарының медианасын анықтаңыз.',
        choices: integerChoices(middle, step: 2),
        explanation:
            'Сандарды өсу ретімен жазғанда ортасында $middle саны тұрады. Бес элементті қатардың медианасы — үшінші элемент.',
        objective: 'Деректер қатарының медианасын анықтау',
      );
    case 5:
      final red = 2 + variant;
      final blue = 3 + (variant * 2) % 7;
      final total = red + blue;
      final correct = '$red/$total';
      return QuestionBody(
        topic: 'uncertainty',
        subtopic: 'probability',
        text:
            'Қорапта $red қызыл және $blue көк шар бар. Кездейсоқ алынған шардың қызыл болу ықтималдығын табыңыз.',
        choices: singleChoices(correct, [
          '$total/$total',
          '1/$total',
          '$red/${total + 1}',
          '${red + 1}/$total',
        ]),
        explanation:
            'Барлығы $total шар, қолайлы жағдай саны $red. Сондықтан ықтималдық P = $red/$total.',
        objective: 'Классикалық ықтималдықты есептеу',
      );
    case 6:
      final scaleKm = 2 + variant % 8;
      final mapCm = 3 + variant;
      final real = scaleKm * mapCm;
      return QuestionBody(
        topic: 'space_form',
        subtopic: 'scale',
        text:
            'Картада 1 см нақты жерде $scaleKm км-ге сәйкес. Екі нүктенің картадағы арақашықтығы $mapCm см болса, нақты қашықтықты табыңыз.',
        choices: integerChoices(real, step: scaleKm),
        explanation:
            'Картаның әр сантиметріне $scaleKm км сәйкес келеді: $mapCm · $scaleKm = $real км.',
        objective: 'Масштабты пайдаланып нақты қашықтықты анықтау',
      );
    case 7:
      final width = 4 + variant;
      final length = width + 3 + variant % 6;
      final perimeter = 2 * (width + length);
      return QuestionBody(
        topic: 'space_form',
        subtopic: 'perimeter_area',
        text:
            'Тік төртбұрыш пішінді бөлменің ұзындығы $length м, ені $width м. Бөлменің периметрін табыңыз.',
        choices: integerChoices(perimeter, step: 2),
        explanation:
            'Периметр P = 2(a + b) = 2 · ($length + $width) = $perimeter м.',
        objective: 'Тік төртбұрыштың периметрін өмірлік жағдайда есептеу',
      );
    case 8:
      final a = 2 + variant % 5;
      final b = 3 + (variant ~/ 5) % 6;
      final c = 4 + variant;
      final surface = 2 * (a * b + a * c + b * c);
      return QuestionBody(
        topic: 'space_form',
        subtopic: 'surface_area',
        text:
            'Өлшемдері $a см, $b см және $c см болатын тікбұрышты қораптың толық бетінің ауданын табыңыз.',
        choices: integerChoices(surface, step: 2),
        explanation:
            'Толық бет ауданы S = 2(ab + ac + bc) = 2·(${a * b} + ${a * c} + ${b * c}) = $surface см².',
        objective: 'Тікбұрышты параллелепипедтің толық бетінің ауданын есептеу',
      );
    case 9:
      final monday = 18 + variant;
      final tuesday = monday + 4;
      final wednesday = monday - 3;
      final maximum = tuesday;
      return QuestionBody(
        topic: 'change_dependencies',
        subtopic: 'table_analysis',
        context:
            'Кітапханаға келушілер саны: дүйсенбі — $monday, сейсенбі — $tuesday, сәрсенбі — $wednesday адам.',
        text:
            'Кесте бойынша келушілер саны ең көп болған күндегі көрсеткішті табыңыз.',
        choices: integerChoices(maximum, step: 1),
        explanation:
            'Үш көрсеткішті салыстырамыз: $monday, $tuesday және $wednesday. Ең үлкені — $maximum.',
        objective: 'Кестелік деректерді салыстыру және максимумды табу',
      );
    case 10:
      final fixed = 350 + (variant % 5) * 50;
      final perKm = 80 + (variant % 4) * 10;
      final km = 4 + variant;
      final total = fixed + perKm * km;
      return QuestionBody(
        topic: 'change_dependencies',
        subtopic: 'linear_model',
        text:
            'Такси шақыру құны $fixed теңге және әр километрге $perKm теңге алынады. $km км жолдың жалпы құнын табыңыз.',
        choices: integerChoices(total, step: perKm),
        explanation:
            'Жалпы құн: тұрақты төлем + жол ақысы = $fixed + $perKm·$km = $total теңге.',
        objective: 'Сызықтық тәуелділікті тұрмыстық есепте қолдану',
      );
    default:
      final start = 3 + variant;
      final difference = 2 + variant % 6;
      final fifth = start + 4 * difference;
      return QuestionBody(
        topic: 'change_dependencies',
        subtopic: 'sequences',
        text:
            'Қатардың бірінші саны $start. Әр келесі сан алдыңғысынан $difference-ге артық. Қатардың бесінші санын табыңыз.',
        choices: integerChoices(fifth, step: difference),
        explanation:
            'Біріншіден бесіншіге дейін төрт рет $difference қосылады: $start + 4·$difference = $fifth.',
        objective: 'Заңдылық бойынша сандық тізбектің мүшесін табу',
      );
  }
}
