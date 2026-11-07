import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/providers.dart';
import '../../services/auth_service.dart';
import '../../widgets/app_scaffold.dart';

class AuthScreen extends ConsumerStatefulWidget {
  const AuthScreen({super.key});
  @override
  ConsumerState<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends ConsumerState<AuthScreen> {
  final _phone = TextEditingController(text: '+7 ');
  var _busy = false;
  String? _error;

  @override
  void dispose() {
    _phone.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final ready = ref.watch(firebaseReadyProvider);
    return Scaffold(
      appBar: AppBar(backgroundColor: Colors.transparent),
      body: AppPage(
        child: ListView(children: [
          const SizedBox(height: 24),
          Container(
            width: 70,
            height: 70,
            alignment: Alignment.center,
            decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.primaryContainer,
                borderRadius: BorderRadius.circular(23)),
            child: Icon(Icons.cloud_done_rounded,
                color: Theme.of(context).colorScheme.primary, size: 32),
          ),
          const SizedBox(height: 24),
          Text('Нәтижелеріңізді сақтаңыз',
              style: Theme.of(context)
                  .textTheme
                  .headlineMedium
                  ?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          Text('Аккаунт тест нәтижелерін құрылғылар арасында синхрондайды.',
              style: TextStyle(
                  color: Theme.of(context).colorScheme.onSurfaceVariant,
                  height: 1.45)),
          const SizedBox(height: 32),
          TextField(
              controller: _phone,
              keyboardType: TextInputType.phone,
              enabled: ready && !_busy,
              decoration: const InputDecoration(
                  labelText: 'Телефон нөмірі',
                  prefixIcon: Icon(Icons.phone_outlined))),
          const SizedBox(height: 16),
          FilledButton(
              onPressed: ready && !_busy ? _phoneSignIn : null,
              child: _busy ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2)) : const Text('SMS арқылы жалғастыру')),
          const Padding(
              padding: EdgeInsets.symmetric(vertical: 18),
              child: Row(children: [
                Expanded(child: Divider()),
                Padding(
                    padding: EdgeInsets.symmetric(horizontal: 12),
                    child: Text('немесе')),
                Expanded(child: Divider())
              ])),
          OutlinedButton.icon(
              onPressed: ready && !_busy ? _googleSignIn : null,
              icon: const Icon(Icons.g_mobiledata_rounded, size: 27),
              label: const Text('Google арқылы кіру'),
              style: OutlinedButton.styleFrom(
                  minimumSize: const Size(40, 54),
                  shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16)))),
          const SizedBox(height: 8),
          TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Қонақ ретінде жалғастыру')),
          if (!ready) ...[
            const SizedBox(height: 16),
            SurfaceCard(
                color: Theme.of(context).colorScheme.surfaceContainerHighest,
                child: const Text(
                    'Бұлтпен синхрондау әзірге қолжетімсіз. Қонақ ретінде дайындықты жалғастыра аласыз.',
                    style: TextStyle(fontSize: 12))),
          ],
          if (_error != null) ...[
            const SizedBox(height: 16),
            Text(_error!,
                style: TextStyle(color: Theme.of(context).colorScheme.error)),
          ],
        ]),
      ),
    );
  }

  Future<void> _googleSignIn() async {
    await _run(() async {
      await AuthService().signInWithGoogle();
    });
  }

  Future<void> _phoneSignIn() async {
    final service = AuthService();
    await _run(() async {
      final verificationId =
          await service.sendPhoneCode(_phone.text.replaceAll(' ', ''));
      if (verificationId == 'automatic' || !mounted) return;
      final code = await _requestCode();
      if (code != null) await service.confirmPhoneCode(verificationId, code);
    });
  }

  Future<String?> _requestCode() async {
    final controller = TextEditingController();
    final result = await showDialog<String>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('SMS коды'),
        content: TextField(
            controller: controller,
            keyboardType: TextInputType.number,
            maxLength: 6,
            autofocus: true),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Бас тарту')),
          FilledButton(
              onPressed: () => Navigator.pop(context, controller.text),
              child: const Text('Растау'))
        ],
      ),
    );
    controller.dispose();
    return result;
  }

  Future<void> _run(Future<void> Function() action) async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await action();
      if (mounted) Navigator.pop(context);
    } catch (error) {
      if (mounted) setState(() => _error = 'Кіру мүмкін болмады: $error');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }
}
