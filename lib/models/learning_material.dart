import 'exam_models.dart';

class LearningMaterial {
  const LearningMaterial({
    required this.id,
    required this.subject,
    required this.topic,
    required this.title,
    required this.summary,
    required this.notes,
    required this.provider,
    required this.sourceUrl,
    required this.objective,
    this.videoId,
    this.durationMinutes,
    this.language = 'kk',
  });

  final String id;
  final Subject subject;
  final String topic;
  final String title;
  final String summary;
  final List<String> notes;
  final String provider;
  final String sourceUrl;
  final String objective;
  final String? videoId;
  final int? durationMinutes;
  final String language;

  bool get hasVideo => videoId != null && videoId!.isNotEmpty;

  factory LearningMaterial.fromJson(Map<String, dynamic> json) =>
      LearningMaterial(
        id: json['id'] as String,
        subject: Subject.values.byName(json['subject'] as String),
        topic: json['topic'] as String,
        title: json['title'] as String,
        summary: json['summary'] as String,
        notes: List<String>.from(json['notes'] as List<dynamic>),
        provider: json['provider'] as String,
        sourceUrl: json['sourceUrl'] as String,
        objective: json['objective'] as String,
        videoId: json['videoId'] as String?,
        durationMinutes: json['durationMinutes'] as int?,
        language: (json['language'] ?? 'kk') as String,
      );
}
