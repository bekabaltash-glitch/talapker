import 'exam_models.dart';

class ProfileCombination {
  const ProfileCombination({
    required this.id,
    required this.first,
    required this.second,
    this.recommended = false,
  });

  final String id;
  final Subject first;
  final Subject second;
  final bool recommended;

  List<Subject> get subjects => [first, second];

  String label(String language) =>
      '${first.label(language)} + ${second.label(language)}';
}

const profileCombinations = <ProfileCombination>[
  ProfileCombination(
      id: 'mathematics_physics',
      first: Subject.mathematics,
      second: Subject.physics),
  ProfileCombination(
      id: 'mathematics_informatics',
      first: Subject.mathematics,
      second: Subject.informatics,
      recommended: true),
  ProfileCombination(
      id: 'mathematics_geography',
      first: Subject.mathematics,
      second: Subject.geography),
  ProfileCombination(
      id: 'biology_chemistry',
      first: Subject.biology,
      second: Subject.chemistry),
  ProfileCombination(
      id: 'biology_geography',
      first: Subject.biology,
      second: Subject.geography),
  ProfileCombination(
      id: 'foreign_language_world_history',
      first: Subject.foreignLanguage,
      second: Subject.worldHistory),
  ProfileCombination(
      id: 'geography_foreign_language',
      first: Subject.geography,
      second: Subject.foreignLanguage),
  ProfileCombination(
      id: 'world_history_law',
      first: Subject.worldHistory,
      second: Subject.law),
  ProfileCombination(
      id: 'world_history_geography',
      first: Subject.worldHistory,
      second: Subject.geography),
  ProfileCombination(
      id: 'kazakh_language_literature',
      first: Subject.kazakhLanguage,
      second: Subject.kazakhLiterature),
  ProfileCombination(
      id: 'russian_language_literature',
      first: Subject.russianLanguage,
      second: Subject.russianLiterature),
  ProfileCombination(
      id: 'chemistry_physics',
      first: Subject.chemistry,
      second: Subject.physics),
];

ProfileCombination profileCombinationById(String? id) =>
    profileCombinations.firstWhere(
      (item) => item.id == id,
      orElse: () => profileCombinations[1],
    );
