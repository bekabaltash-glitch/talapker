import 'package:flutter/material.dart';

/// Shared palette. Darker foregrounds keep the soft brand colors readable.
abstract final class AppColors {
  static const accent = Color(0xFF5B8DEF);
  static const accentDark = Color(0xFF9CBDF8);
  static const secondary = Color(0xFF8FD3C7);
  static const success = Color(0xFF287666);
  static const warning = Color(0xFF8C6C35);
  static const danger = Color(0xFFB65361);
  static const ink = Color(0xFF1F2937);
  static const muted = Color(0xFF6B7280);
  static const canvas = Color(0xFFF7F9FC);
  static const border = Color(0xFFE5E7EB);
  static const darkCanvas = Color(0xFF121923);
}

abstract final class AppTheme {
  static ThemeData light() => _build(Brightness.light);
  static ThemeData dark() => _build(Brightness.dark);

  static ThemeData _build(Brightness brightness) {
    final dark = brightness == Brightness.dark;
    final scheme = ColorScheme.fromSeed(
      seedColor: AppColors.accent,
      brightness: brightness,
    ).copyWith(
      primary: dark ? AppColors.accentDark : AppColors.accent,
      onPrimary: const Color(0xFF10264B),
      primaryContainer: dark ? const Color(0xFF253B5B) : const Color(0xFFEBF1FE),
      onPrimaryContainer: dark ? const Color(0xFFD5E3FF) : const Color(0xFF315A9D),
      secondary: AppColors.secondary,
      onSecondary: const Color(0xFF194C43),
      secondaryContainer: dark ? const Color(0xFF233F3D) : const Color(0xFFEAF7F3),
      onSecondaryContainer: dark ? const Color(0xFFB7E6DA) : const Color(0xFF286B5C),
      surface: dark ? const Color(0xFF1C2633) : Colors.white,
      onSurface: dark ? const Color(0xFFEDF2F9) : AppColors.ink,
      onSurfaceVariant: dark ? const Color(0xFFAAB7C9) : AppColors.muted,
      outline: dark ? const Color(0xFF69788C) : const Color(0xFF8993A3),
      outlineVariant: dark ? const Color(0xFF344153) : AppColors.border,
      error: dark ? const Color(0xFFF0A8B1) : AppColors.danger,
      errorContainer: dark ? const Color(0xFF462C36) : const Color(0xFFFBEFF1),
    );
    final rounded = RoundedRectangleBorder(borderRadius: BorderRadius.circular(16));
    final baseText = ThemeData(brightness: brightness).textTheme;
    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: scheme,
      scaffoldBackgroundColor: dark ? AppColors.darkCanvas : AppColors.canvas,
      visualDensity: VisualDensity.standard,
      materialTapTargetSize: MaterialTapTargetSize.padded,
      textTheme: baseText.apply(bodyColor: scheme.onSurface, displayColor: scheme.onSurface).copyWith(
        headlineMedium: TextStyle(fontSize: 28, height: 1.2, letterSpacing: -.7, fontWeight: FontWeight.w700, color: scheme.onSurface),
        headlineSmall: TextStyle(fontSize: 24, height: 1.25, letterSpacing: -.5, fontWeight: FontWeight.w700, color: scheme.onSurface),
        titleLarge: TextStyle(fontSize: 20, height: 1.3, letterSpacing: -.3, fontWeight: FontWeight.w600, color: scheme.onSurface),
        titleMedium: TextStyle(fontSize: 16, height: 1.4, fontWeight: FontWeight.w600, color: scheme.onSurface),
        bodyLarge: TextStyle(fontSize: 16, height: 1.5, color: scheme.onSurface),
        bodyMedium: TextStyle(fontSize: 14, height: 1.5, color: scheme.onSurface),
        bodySmall: TextStyle(fontSize: 12, height: 1.4, color: scheme.onSurfaceVariant),
      ),
      cardTheme: CardThemeData(elevation: 0, color: scheme.surface, margin: EdgeInsets.zero, shape: rounded),
      appBarTheme: AppBarTheme(
        elevation: 0, scrolledUnderElevation: 0, centerTitle: false,
        backgroundColor: dark ? AppColors.darkCanvas : AppColors.canvas,
        titleSpacing: 24,
        titleTextStyle: TextStyle(color: scheme.onSurface, fontSize: 20, fontWeight: FontWeight.w600),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true, fillColor: scheme.surface,
        hintStyle: TextStyle(color: scheme.onSurfaceVariant, fontSize: 14),
        contentPadding: const EdgeInsets.all(16),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: scheme.outlineVariant)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: scheme.outlineVariant)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: scheme.primary, width: 2)),
      ),
      filledButtonTheme: FilledButtonThemeData(style: FilledButton.styleFrom(
        minimumSize: const Size(48, 56), elevation: 0, shape: rounded,
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
        textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
      )),
      outlinedButtonTheme: OutlinedButtonThemeData(style: OutlinedButton.styleFrom(
        foregroundColor: scheme.onPrimaryContainer, minimumSize: const Size(48, 56),
        side: BorderSide(color: scheme.outlineVariant), shape: rounded,
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
        textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
      )),
      textButtonTheme: TextButtonThemeData(style: TextButton.styleFrom(
        foregroundColor: scheme.onPrimaryContainer, minimumSize: const Size(48, 48),
      )),
      iconButtonTheme: IconButtonThemeData(style: IconButton.styleFrom(minimumSize: const Size(48, 48))),
      chipTheme: ChipThemeData(
        side: BorderSide(color: scheme.outlineVariant),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
        selectedColor: scheme.primaryContainer, backgroundColor: scheme.surface,
        labelStyle: TextStyle(fontSize: 13, fontWeight: FontWeight.w500, color: scheme.onSurface),
      ),
      navigationBarTheme: NavigationBarThemeData(
        height: 80, elevation: 0, backgroundColor: scheme.surface,
        indicatorColor: scheme.primaryContainer,
        iconTheme: WidgetStateProperty.resolveWith((states) => IconThemeData(
          size: 24, color: states.contains(WidgetState.selected) ? scheme.onPrimaryContainer : scheme.onSurfaceVariant,
        )),
        labelTextStyle: WidgetStateProperty.resolveWith((states) => TextStyle(
          fontSize: 11, fontWeight: states.contains(WidgetState.selected) ? FontWeight.w600 : FontWeight.w400,
          color: states.contains(WidgetState.selected) ? scheme.onPrimaryContainer : scheme.onSurfaceVariant,
        )),
      ),
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: scheme.surface, showDragHandle: true,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      ),
      dialogTheme: DialogThemeData(backgroundColor: scheme.surface, elevation: 0, shape: rounded),
      listTileTheme: ListTileThemeData(
        iconColor: scheme.onSurfaceVariant, contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        minVerticalPadding: 16, shape: rounded,
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(
        color: scheme.primary, linearTrackColor: scheme.primaryContainer,
        circularTrackColor: scheme.primaryContainer, linearMinHeight: 6,
      ),
      snackBarTheme: SnackBarThemeData(behavior: SnackBarBehavior.floating, shape: rounded, elevation: 2),
      dividerTheme: DividerThemeData(color: scheme.outlineVariant, thickness: 1, space: 24),
    );
  }
}
