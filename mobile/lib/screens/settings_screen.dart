import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/accessibility_provider.dart';
import '../providers/auth_provider.dart';
import '../providers/chat_provider.dart';
import '../providers/navigation_provider.dart';
import '../providers/voice_assistant_provider.dart';
import '../theme/app_theme.dart';
import 'audit_screen.dart';
import '../widgets/pin_dialog.dart';
import 'help_screen.dart';
import 'insights_screen.dart';
import 'users_screen.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final a11y = context.watch<AccessibilityProvider>();
    final auth = context.watch<AuthProvider>();
    final chat = context.watch<ChatProvider>();
    final nav = context.read<NavigationProvider>();
    final voice = context.watch<VoiceAssistantProvider>();

    final width = MediaQuery.sizeOf(context).width;
    final side = width > 820 ? (width - 780) / 2 : 16.0;

    return ListView(
      padding: EdgeInsets.fromLTRB(side, 8, side, 120),
      children: [
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            gradient: AppColors.heroGradient,
            borderRadius: BorderRadius.circular(24),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'الإعدادات',
                style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 6),
              Text(
                'التحكم الصوتي · الوصولية',
                style: TextStyle(color: Colors.white.withValues(alpha: 0.85)),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        const Text(
          'التحكم الصوتي',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 8),
        _SwitchTile(
          title: 'الاستماع الدائم (بدون لمس)',
          subtitle: 'يستمع المساعد تلقائياً بعد كل رد، دون الحاجة لأي ضغطة',
          value: a11y.handsFree,
          onChanged: a11y.setHandsFree,
          icon: Icons.hearing_rounded,
        ),
        _SwitchTile(
          title: 'وضع الراحة وكلمة التنبيه',
          subtitle: 'بعد دقيقة من الصمت ينام المساعد، ويستيقظ عند قول «يا مساعد»',
          value: a11y.autoSleep,
          onChanged: a11y.setAutoSleep,
          icon: Icons.bedtime_rounded,
        ),
        _SwitchTile(
          title: 'قراءة الردود صوتياً',
          subtitle: 'تشغيل Text-to-Speech تلقائياً',
          value: a11y.autoSpeak,
          onChanged: a11y.setAutoSpeak,
          icon: Icons.volume_up_rounded,
        ),
        Container(
          margin: const EdgeInsets.only(bottom: 8),
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppColors.navy.withValues(alpha: 0.06)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Row(
                children: [
                  Icon(Icons.speed_rounded, color: AppColors.primary),
                  SizedBox(width: 12),
                  Text('سرعة الكلام', style: TextStyle(fontWeight: FontWeight.w800)),
                ],
              ),
              Slider(
                value: a11y.speechRate,
                min: 0.2,
                max: 0.9,
                divisions: 7,
                label: a11y.speechRate < 0.42
                    ? 'بطيء'
                    : (a11y.speechRate > 0.62 ? 'سريع' : 'عادي'),
                onChanged: a11y.setSpeechRate,
              ),
            ],
          ),
        ),
        _SwitchTile(
          title: 'إظهار مربع النص فوق الدائرة',
          subtitle: 'أخفِه لتبقى الدائرة وحدها. يمكنك أيضاً قول: اخفي المربع',
          value: a11y.showCaptions,
          onChanged: a11y.setShowCaptions,
          icon: Icons.subtitles_rounded,
        ),
        _VoiceprintCard(voice: voice),
        const SizedBox(height: 18),
        const Text(
          'الوصولية',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 8),
        _SwitchTile(
          title: 'تباين عالي',
          subtitle: 'ألوان أوضح ونصوص أقوى',
          value: a11y.highContrast,
          onChanged: a11y.setHighContrast,
          icon: Icons.contrast_rounded,
        ),
        _SwitchTile(
          title: 'أزرار كبيرة',
          subtitle: 'مساحات لمس أوسع وأسهل',
          value: a11y.largeControls,
          onChanged: a11y.setLargeControls,
          icon: Icons.touch_app_rounded,
        ),
        const SizedBox(height: 12),
        ListTile(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          tileColor: Colors.white,
          leading: const Icon(Icons.delete_outline_rounded, color: AppColors.rose),
          title: const Text('حذف المحادثة', style: TextStyle(fontWeight: FontWeight.w700)),
          subtitle: const Text('مسح كل رسائل المساعد من هذا الحساب'),
          trailing: const Icon(Icons.chevron_left),
          onTap: () async {
            final confirmed = await showDialog<bool>(
              context: context,
              builder: (ctx) => AlertDialog(
                title: const Text('حذف المحادثة'),
                content: const Text(
                  'سيتم حذف كل الرسائل من هذا الحساب. لا يمكن التراجع.',
                ),
                actions: [
                  TextButton(
                    onPressed: () => Navigator.of(ctx).pop(false),
                    child: const Text('إلغاء'),
                  ),
                  FilledButton(
                    onPressed: () => Navigator.of(ctx).pop(true),
                    child: const Text('حذف'),
                  ),
                ],
              ),
            );
            if (confirmed != true || !context.mounted) return;
            final ok = await chat.clearHistory();
            if (!context.mounted) return;
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text(ok ? 'تم حذف المحادثة' : 'تعذر حذف المحادثة')),
            );
          },
        ),
        const SizedBox(height: 8),
        ListTile(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          tileColor: Colors.white,
          leading: const Icon(Icons.help_outline_rounded, color: AppColors.primary),
          title: const Text('أمثلة الأوامر الصوتية', style: TextStyle(fontWeight: FontWeight.w700)),
          trailing: const Icon(Icons.chevron_left),
          onTap: () {
            nav.push(const HelpScreen());
          },
        ),
        const SizedBox(height: 8),
        ListTile(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          tileColor: Colors.white,
          leading: const Icon(Icons.insights_rounded, color: AppColors.primary),
          title: const Text('التحليلات', style: TextStyle(fontWeight: FontWeight.w700)),
          subtitle: const Text('أفضل العملاء والمنتجات، المبالغ المعلقة، المبيعات'),
          trailing: const Icon(Icons.chevron_left),
          onTap: () => nav.push(const InsightsScreen()),
        ),
        if (auth.user?.isAdmin == true) ...[
          const SizedBox(height: 8),
          ListTile(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            tileColor: Colors.white,
            leading: const Icon(Icons.people_alt_rounded, color: AppColors.primary),
            title: const Text('إدارة المستخدمين', style: TextStyle(fontWeight: FontWeight.w700)),
            subtitle: const Text('إضافة مستخدمين وتعيين كلمة المرور'),
            trailing: const Icon(Icons.chevron_left),
            onTap: () {
              nav.push(const UsersScreen());
            },
          ),
          const SizedBox(height: 8),
          ListTile(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            tileColor: Colors.white,
            leading: const Icon(Icons.history_rounded, color: AppColors.rose),
            title: const Text('سجل العمليات', style: TextStyle(fontWeight: FontWeight.w700)),
            subtitle: const Text('من نفّذ ماذا ومتى'),
            trailing: const Icon(Icons.chevron_left),
            onTap: () {
              nav.push(const AuditScreen());
            },
          ),
        ],
      ],
    );
  }
}

class _SwitchTile extends StatelessWidget {
  final String title;
  final String subtitle;
  final bool value;
  final ValueChanged<bool> onChanged;
  final IconData icon;

  const _SwitchTile({
    required this.title,
    required this.subtitle,
    required this.value,
    required this.onChanged,
    required this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.navy.withValues(alpha: 0.06)),
      ),
      child: SwitchListTile(
        value: value,
        onChanged: onChanged,
        secondary: Icon(icon, color: AppColors.primary),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w800)),
        subtitle: Text(subtitle, style: const TextStyle(color: AppColors.muted, fontSize: 12)),
      ),
    );
  }
}

/// "Listen only to me": records the user's voiceprint.
class _VoiceprintCard extends StatelessWidget {
  final VoiceAssistantProvider voice;

  const _VoiceprintCard({required this.voice});

  Future<void> _enroll(BuildContext context) async {
    if (!voice.hasVoiceprint) {
      final pin = await askNewPin(context);
      if (pin != null) await voice.enrollVoice(newPin: pin);
      return;
    }
    final hadPin = voice.voiceprintHasPin;
    final secret = await askVoiceprintUnlock(
      context,
      title: 'إعادة تسجيل البصمة',
      action: 'متابعة',
      hasPin: hadPin,
      onUnlock: voice.unlockVoiceprint,
    );
    if (secret == null || !context.mounted) return;
    // Opened with the password: the code is missing or forgotten, so set one.
    final newPin = secret.pin == null ? await askNewPin(context) : null;
    if (secret.pin == null && newPin == null) return;
    await voice.enrollVoice(secret: secret, newPin: newPin);
  }

  Future<void> _delete(BuildContext context) async {
    final messenger = ScaffoldMessenger.of(context);
    final secret = await askVoiceprintUnlock(
      context,
      title: 'حذف بصمة الصوت',
      action: 'حذف',
      hasPin: voice.voiceprintHasPin,
      onUnlock: voice.deleteVoice,
    );
    if (secret != null) {
      messenger.showSnackBar(const SnackBar(content: Text('تم حذف البصمة')));
    }
  }

  @override
  Widget build(BuildContext context) {
    final enrolled = voice.hasVoiceprint;
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.navy.withValues(alpha: 0.06)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Icon(
                enrolled ? Icons.verified_user_rounded : Icons.record_voice_over_rounded,
                color: enrolled ? AppColors.success : AppColors.primary,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('بصمة صوتي', style: TextStyle(fontWeight: FontWeight.w800)),
                    Text(
                      enrolled
                          ? 'يستمع المساعد إليك أنت فقط ويتجاهل الأصوات الأخرى'
                          : 'بدون بصمة يركّز على المتكلم الأساسي في كل تسجيل',
                      style: const TextStyle(color: AppColors.muted, fontSize: 12),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: FilledButton(
                  onPressed: voice.enrolling ? null : () => _enroll(context),
                  child: Text(enrolled ? 'إعادة التسجيل' : 'سجّل بصمتي'),
                ),
              ),
              if (enrolled) ...[
                const SizedBox(width: 8),
                OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(foregroundColor: AppColors.danger),
                  onPressed: () => _delete(context),
                  icon: const Icon(Icons.lock_rounded, size: 20),
                  label: const Text('حذف'),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }
}
