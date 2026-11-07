import 'package:flutter/material.dart';
import 'package:firebase_analytics/firebase_analytics.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'core/localization/app_strings.dart';
import 'core/providers.dart';
import 'core/theme/app_theme.dart';
import 'features/home/home_screen.dart';
import 'features/onboarding/onboarding_screen.dart';

final languageProvider =
    NotifierProvider<LanguageController, AppLanguage>(LanguageController.new);
final themeModeProvider =
    NotifierProvider<ThemeController, ThemeMode>(ThemeController.new);

class LanguageController extends Notifier<AppLanguage> {
  @override
  AppLanguage build() => AppLanguage.kk;
  void set(AppLanguage language) {
    state = language;
    ref.read(preferencesProvider.future).then(
          (preferences) => preferences.setString('language', language.name),
        );
  }
}

class ThemeController extends Notifier<ThemeMode> {
  @override
  ThemeMode build() => ThemeMode.system;
  void toggle() => setMode(state == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark);

  void setMode(ThemeMode mode) {
    state = mode;
    ref.read(preferencesProvider.future).then(
          (preferences) => preferences.setString('theme_mode', state.name),
        );
  }

  void restore(String? value) {
    if (value == null) return;
    final restored = ThemeMode.values.where((mode) => mode.name == value);
    if (restored.isNotEmpty) state = restored.first;
  }
}

class TalapkerApp extends ConsumerWidget {
  const TalapkerApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    final firebaseReady = ref.watch(firebaseReadyProvider);
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'TALAPKER',
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: ref.watch(themeModeProvider),
      locale: language.locale,
      supportedLocales: const [Locale('kk'), Locale('ru'), Locale('en')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      navigatorObservers: firebaseReady
          ? [FirebaseAnalyticsObserver(analytics: FirebaseAnalytics.instance)]
          : const [],
      home: const _StartupGate(),
    );
  }
}

class _StartupGate extends ConsumerWidget {
  const _StartupGate();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final preferences = ref.watch(preferencesProvider);
    return preferences.when(
      loading: () => const _Splash(),
      error: (_, __) => const HomeScreen(),
      data: (prefs) {
        final language = prefs.getString('language');
        if (language != null) {
          Future.microtask(
            () => ref
                .read(languageProvider.notifier)
                .set(AppLanguage.values.byName(language)),
          );
        }
        Future.microtask(
          () => ref
              .read(themeModeProvider.notifier)
              .restore(prefs.getString('theme_mode')),
        );
        return prefs.getBool('onboarding_complete') == true
            ? const HomeScreen()
            : const OnboardingScreen();
      },
    );
  }
}

class _Splash extends StatelessWidget {
  const _Splash();
  @override
  Widget build(BuildContext context) => Scaffold(
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 72,
                height: 72,
                decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.primary,
                  borderRadius: BorderRadius.circular(24),
                ),
                child: const Icon(Icons.auto_stories_rounded,
                    color: Colors.white, size: 34),
              ),
              const SizedBox(height: 18),
              Text('TALAPKER',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w900, letterSpacing: 2)),
            ],
          ),
        ),
      );
}
