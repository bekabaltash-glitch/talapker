import 'package:flutter/material.dart';

class AppPage extends StatelessWidget {
  const AppPage(
      {required this.child,
      super.key,
      this.padding = const EdgeInsets.fromLTRB(20, 16, 20, 28)});
  final Widget child;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) => SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 720),
            child: Padding(padding: padding, child: child),
          ),
        ),
      );
}

class SurfaceCard extends StatelessWidget {
  const SurfaceCard(
      {required this.child,
      super.key,
      this.padding = const EdgeInsets.all(18),
      this.color});
  final Widget child;
  final EdgeInsets padding;
  final Color? color;

  @override
  Widget build(BuildContext context) => DecoratedBox(
        decoration: BoxDecoration(
          color: color ?? Theme.of(context).colorScheme.surface,
          borderRadius: BorderRadius.circular(22),
          border: Border.all(
              color: Theme.of(context)
                  .colorScheme
                  .outlineVariant
                  .withValues(alpha: .45)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(
                  alpha: Theme.of(context).brightness == Brightness.dark
                      ? .12
                      : .035),
              blurRadius: 24,
              offset: const Offset(0, 8),
            ),
          ],
        ),
        child: Padding(padding: padding, child: child),
      );
}

class Pill extends StatelessWidget {
  const Pill({required this.label, super.key, this.icon, this.color});
  final String label;
  final IconData? icon;
  final Color? color;
  @override
  Widget build(BuildContext context) {
    final tint = color ?? Theme.of(context).colorScheme.primary;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
      decoration: BoxDecoration(
          color: tint.withValues(alpha: .11),
          borderRadius: BorderRadius.circular(99)),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        if (icon != null) ...[
          Icon(icon, color: tint, size: 16),
          const SizedBox(width: 5)
        ],
        Text(label,
            style: TextStyle(
                color: tint, fontWeight: FontWeight.w700, fontSize: 12)),
      ]),
    );
  }
}
