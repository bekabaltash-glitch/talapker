import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:talapker_app/app.dart';

void main() {
  testWidgets('first launch shows premium onboarding', (tester) async {
    SharedPreferences.setMockInitialValues({});
    await tester.pumpWidget(const ProviderScope(child: TalapkerApp()));
    await tester.pumpAndSettle();
    expect(find.text('TALAPKER'), findsOneWidget);
    expect(find.byIcon(Icons.auto_stories_rounded), findsOneWidget);
    expect(find.textContaining('ҰБТ'), findsWidgets);
  });
}
