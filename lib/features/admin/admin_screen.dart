import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';

import '../../widgets/app_scaffold.dart';

class AdminQuestionReviewScreen extends StatelessWidget {
  const AdminQuestionReviewScreen({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Сұрақтарды тексеру')),
        body: StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
          stream: FirebaseFirestore.instance
              .collection('questions')
              .where('status', isEqualTo: 'needs_review')
              .limit(50)
              .snapshots(),
          builder: (context, snapshot) {
            if (snapshot.hasError) {
              return const Center(
                  child: Text('Деректерді жүктеу мүмкін болмады.'));
            }
            if (!snapshot.hasData) {
              return const Center(child: CircularProgressIndicator());
            }
            if (snapshot.data!.docs.isEmpty) {
              return const Center(child: Text('Тексерілетін сұрақ жоқ.'));
            }
            return AppPage(
              child: ListView.separated(
                itemCount: snapshot.data!.docs.length,
                separatorBuilder: (_, __) => const SizedBox(height: 10),
                itemBuilder: (context, index) {
                  final doc = snapshot.data!.docs[index];
                  final data = doc.data();
                  return SurfaceCard(
                      child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                        Text(data['text'] as String? ?? '',
                            style:
                                const TextStyle(fontWeight: FontWeight.w800)),
                        const SizedBox(height: 8),
                        Text(
                            '${data['subject']} • ${data['topic']} • ${data['difficulty']}'),
                        const SizedBox(height: 12),
                        Row(children: [
                          Expanded(
                              child: OutlinedButton(
                                  onPressed: () => doc.reference.update({
                                        'status': 'rejected',
                                        'isActive': false
                                      }),
                                  child: const Text('Қабылдамау'))),
                          const SizedBox(width: 8),
                          Expanded(
                              child: FilledButton(
                                  onPressed: () => doc.reference.update({
                                        'status': 'approved',
                                        'isActive': true,
                                        'reviewedAt':
                                            FieldValue.serverTimestamp()
                                      }),
                                  child: const Text('Мақұлдау'))),
                        ]),
                      ]));
                },
              ),
            );
          },
        ),
      );
}
