import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../services/api_service.dart';
import '../theme/app_theme.dart';

/// Asks for the voiceprint lock code (or the account password if it was
/// forgotten). [onUnlock] talks to the server; its error is shown here and the
/// dialog stays open. Returns what opened the lock, or null if cancelled.
Future<VoiceprintSecret?> askVoiceprintUnlock(
  BuildContext context, {
  required String title,
  required String action,
  required bool hasPin,
  required Future<void> Function(VoiceprintSecret secret) onUnlock,
}) {
  return showDialog<VoiceprintSecret>(
    context: context,
    builder: (_) => _UnlockDialog(
      title: title,
      action: action,
      hasPin: hasPin,
      onUnlock: onUnlock,
    ),
  );
}

/// Chooses a new lock code, typed twice. Returns null if cancelled.
Future<String?> askNewPin(BuildContext context) {
  return showDialog<String>(context: context, builder: (_) => const _NewPinDialog());
}

class _UnlockDialog extends StatefulWidget {
  final String title;
  final String action;
  final bool hasPin;
  final Future<void> Function(VoiceprintSecret secret) onUnlock;

  const _UnlockDialog({
    required this.title,
    required this.action,
    required this.hasPin,
    required this.onUnlock,
  });

  @override
  State<_UnlockDialog> createState() => _UnlockDialogState();
}

class _UnlockDialogState extends State<_UnlockDialog> {
  final _controller = TextEditingController();
  late bool _usePin = widget.hasPin;
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final value = _controller.text;
    if (value.isEmpty || _busy) return;
    final secret = _usePin ? VoiceprintSecret(pin: value) : VoiceprintSecret(password: value);
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.onUnlock(secret);
      if (mounted) Navigator.pop(context, secret);
    } catch (e) {
      if (!mounted) return;
      _controller.clear();
      setState(() {
        _busy = false;
        _error = e.toString().replaceAll('Exception: ', '');
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      icon: const Icon(Icons.lock_rounded, color: AppColors.primary, size: 36),
      title: Text(widget.title, textAlign: TextAlign.center),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (_usePin)
            _PinField(
              key: const ValueKey('pin'),
              controller: _controller,
              label: 'رمز القفل',
              error: _error,
              onSubmitted: _submit,
            )
          else
            TextField(
              key: const ValueKey('password'),
              controller: _controller,
              autofocus: true,
              obscureText: true,
              onSubmitted: (_) => _submit(),
              decoration: InputDecoration(
                labelText: 'كلمة مرور الحساب',
                errorText: _error,
                errorMaxLines: 3,
              ),
            ),
          if (widget.hasPin)
            TextButton(
              onPressed: _busy
                  ? null
                  : () => setState(() {
                        _usePin = !_usePin;
                        _error = null;
                        _controller.clear();
                      }),
              child: Text(_usePin ? 'نسيت الرمز؟ استخدم كلمة المرور' : 'استخدم رمز القفل'),
            ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: _busy ? null : () => Navigator.pop(context),
          child: const Text('إلغاء'),
        ),
        FilledButton(onPressed: _busy ? null : _submit, child: Text(widget.action)),
      ],
    );
  }
}

class _NewPinDialog extends StatefulWidget {
  const _NewPinDialog();

  @override
  State<_NewPinDialog> createState() => _NewPinDialogState();
}

class _NewPinDialogState extends State<_NewPinDialog> {
  final _first = TextEditingController();
  final _second = TextEditingController();
  String? _error;

  @override
  void dispose() {
    _first.dispose();
    _second.dispose();
    super.dispose();
  }

  void _submit() {
    if (_first.text.length < 4) {
      setState(() => _error = 'الرمز من 4 إلى 8 أرقام');
    } else if (_first.text != _second.text) {
      setState(() => _error = 'الرمزان غير متطابقين');
    } else {
      Navigator.pop(context, _first.text);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      icon: const Icon(Icons.lock_rounded, color: AppColors.primary, size: 36),
      title: const Text('اختر رمز قفل للبصمة', textAlign: TextAlign.center),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Text('لن يستطيع أحد حذف بصمتك أو تغييرها دون هذا الرمز.'),
          const SizedBox(height: 14),
          _PinField(controller: _first, label: 'الرمز (4 إلى 8 أرقام)'),
          const SizedBox(height: 10),
          _PinField(
            controller: _second,
            label: 'أعد كتابة الرمز',
            error: _error,
            autofocus: false,
            onSubmitted: _submit,
          ),
        ],
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('إلغاء')),
        FilledButton(onPressed: _submit, child: const Text('متابعة')),
      ],
    );
  }
}

class _PinField extends StatelessWidget {
  final TextEditingController controller;
  final String label;
  final String? error;
  final bool autofocus;
  final VoidCallback? onSubmitted;

  const _PinField({
    super.key,
    required this.controller,
    required this.label,
    this.error,
    this.autofocus = true,
    this.onSubmitted,
  });

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      autofocus: autofocus,
      obscureText: true,
      keyboardType: TextInputType.number,
      textAlign: TextAlign.center,
      textDirection: TextDirection.ltr,
      inputFormatters: [
        FilteringTextInputFormatter.digitsOnly,
        LengthLimitingTextInputFormatter(8),
      ],
      style: const TextStyle(fontSize: 22, letterSpacing: 6),
      onSubmitted: (_) => onSubmitted?.call(),
      decoration: InputDecoration(labelText: label, errorText: error, errorMaxLines: 3),
    );
  }
}
