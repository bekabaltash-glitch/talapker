import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';

enum QuestionReportType { wrongAnswer, wording, duplicate, image, other }

class QuestionReportService {
  QuestionReportService({FirebaseFirestore? firestore, FirebaseAuth? auth})
      : _firestore = firestore ?? FirebaseFirestore.instance,
        _auth = auth ?? FirebaseAuth.instance;
  final FirebaseFirestore _firestore;
  final FirebaseAuth _auth;

  Future<void> report(String questionId, QuestionReportType type,
      {String? note}) async {
    final uid = _auth.currentUser?.uid;
    if (uid == null) {
      throw StateError('Reporting requires a synchronized account.');
    }
    await _firestore.collection('questionReports').add({
      'uid': uid,
      'questionId': questionId,
      'type': switch (type) {
        QuestionReportType.wrongAnswer => 'wrong_answer',
        QuestionReportType.wording => 'wording',
        QuestionReportType.duplicate => 'duplicate',
        QuestionReportType.image => 'image',
        QuestionReportType.other => 'other',
      },
      if (note != null && note.trim().isNotEmpty) 'note': note.trim(),
      'status': 'open',
      'createdAt': FieldValue.serverTimestamp(),
    });
  }
}
