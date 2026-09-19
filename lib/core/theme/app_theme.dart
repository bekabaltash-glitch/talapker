import 'package:flutter/material.dart';

abstract final class AppColors {
  static const accent = Color(0xFF6558F5);
  static const accentDark = Color(0xFF8B82FF);
  static const success = Color(0xFF21A67A);
  static const warning = Color(0xFFF3A83B);
  static const danger = Color(0xFFE85D6A);
  static const ink = Color(0xFF172033);
  static const muted = Color(0xFF667085);
  static const canvas = Color(0xFFF6F7FB);
  static const darkCanvas = Color(0xFF0F1420);
}

abstract final class AppTheme {
  static ThemeData light() => _build(Brightness.light);
  static ThemeData dark() => _build(Brightness.dark);

  static ThemeData _build(Brightness brightness) {
    final dark = brightness == Brightness.dark;
    final scheme = ColorScheme.fromSeed(
      seedColor: dark ? AppColors.accentDark : AppColors.accent,
      brightness: brightness,
      surface: dark ? const Color(0xFF181F2D) : Colors.white,
    );
    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: scheme,
      scaffoldBackgroundColor: dark ? AppColors.darkCanvas : AppColors.canvas,
      fontFamily: 'sans-serif',
      textTheme: ThemeData(brightness: brightness).textTheme.apply(
            bodyColor: dark ? Colors.white : AppColors.ink,
            displayColor: dark ? Colors.white : AppColors.ink,
          ),
      cardTheme: CardThemeData(
        elevation: 0,
        color: scheme.surface,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: dark ? Colors.white.withValues(alpha: .06) : Colors.white,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide.none,
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(48, 54),
          shape:
              RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        height: 72,
        elevation: 0,
        backgroundColor: scheme.surface,
        indicatorColor: scheme.primary.withValues(alpha: .13),
      ),
      dividerTheme:
          DividerThemeData(color: scheme.outlineVariant.withValues(alpha: .5)),
    );
  }
}
