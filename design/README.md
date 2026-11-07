# TALAPKER visual refresh

Open `redesign.html` in a browser for the 20-frame visual reference. The board uses illustrative content and is not an executable Flutter build. The toolbar switches light/dark presentation and filters the UI kit. Scroll inside each phone to review its full content.

## Implemented in Flutter

- Exact requested light palette, with mint and blue tinted containers. Dark mode uses corresponding calm surfaces.
- Platform-native typography (SF on Apple platforms, Roboto on Android), clear heading/body hierarchy, lighter weights.
- Shared 24px page/card padding, 16px control corners, 24px card/sheet corners, subtle card shadows.
- 56px primary and secondary buttons; 48px minimum icon/text button targets.
- Shared field, chip, app bar, bottom navigation, dialog, sheet, progress, list and snackbar themes.
- Reusable SurfaceCard, Pill, SectionHeader, AppStateView, and AppLoadingState components.
- Mint dashboard countdown, less saturated practice hero, text-aware grid heights, larger library filter area.
- Library loading, empty and retry states; sign-in busy feedback and user-facing offline copy.
- Typography and spacing updates across onboarding, auth, dashboard/profile/practice, materials/details, test setup/intro/exam, results, statistics, smart plan and admin review.

The brand blue is used with dark button text; small blue labels use a darker companion tone for legibility. Red is reserved for errors and incorrect answers.

## Verification

The visual reference was opened and inspected in the browser. The changed Dart files pass `git diff --check`. Flutter and Dart SDKs are absent on this host; the inherited package configuration points to a Windows installation, so Flutter analysis, tests, build and device rendering remain unverified. With Flutter available, run:

```sh
flutter pub get
flutter analyze
flutter test
flutter run
```

Check narrow phones, large text, Kazakh/Russian strings, keyboard-open authentication, dark mode, and the full test/resume/result flow on a device. Existing Android changes were left as found.
