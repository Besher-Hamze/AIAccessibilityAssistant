import 'package:ai_accessibility_assistant/services/api_service.dart';
import 'package:ai_accessibility_assistant/utils/arabic_numbers.dart';
import 'package:ai_accessibility_assistant/utils/speech_text.dart';
import 'package:ai_accessibility_assistant/voice/arabic_text.dart';
import 'package:ai_accessibility_assistant/voice/voice_command_router.dart';
import 'package:ai_accessibility_assistant/widgets/pin_dialog.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

VoiceAction? parse(String t) => VoiceCommandRouter.parse(ArabicText.normalize(t));

void main() {
  test('numbers as words', () {
    const cases = {
      0: 'صفر',
      11: 'أحد عشر',
      25: 'خمسة وعشرون',
      100: 'مئة',
      1000: 'ألف',
      2000: 'ألفان',
      3000: 'ثلاثة آلاف',
      10000: 'عشرة آلاف',
      35000: 'خمسة وثلاثون ألف',
      250000: 'مئتان وخمسون ألف',
      1000550: 'مليون وخمسمئة وخمسون',
      1550000: 'مليون وخمسمئة وخمسون ألف',
      3275000: 'ثلاثة ملايين ومئتان وخمسة وسبعون ألف',
      2000000000: 'ملياران',
    };
    cases.forEach((n, w) => expect(ArabicNumbers.words(n), w));
  });

  test('a full invoice reply is speakable', () {
    expect(
      sanitizeForSpeech('آخر فاتورة رقم INV-SEED-002 للعميل خالد بمبلغ 1,550,000 ليرة وحالتها PENDING.'),
      'آخر فاتورة رقم اثنان للعميل خالد بمبلغ مليون وخمسمئة وخمسون ألف ليرة وحالتها معلقة.',
    );
    expect(sanitizeForSpeech('INV-00012 بمبلغ 250,000 ل.س'), 'رقم اثنا عشر بمبلغ مئتان وخمسون ألف ليرة');
    expect(sanitizeForSpeech('عدد 3 فواتير و 3 عملاء'), 'عدد ثلاث فواتير و ثلاثة عملاء');
    expect(sanitizeForSpeech('المبلغ 12.5 ليرة'), 'المبلغ اثنتا عشرة فاصلة خمسة ليرة');
    expect(sanitizeForSpeech('بتاريخ 2026-10-20'), 'بتاريخ عشرون تشرين الأول ألفان وستة وعشرون');
    expect(sanitizeForSpeech('رقمه 0944'), isNot(contains('0')));
    expect(sanitizeForSpeech('هاتفه 0944001122'), startsWith('هاتفه صفر، تسعة، أربعة'));
  });

  test('settings page, also when misheard', () {
    for (final t in [
      'روح عصفحة الإعدادات',
      'روح عصفحة الاغدادات',
      'روح أصفحة الإعدادات',
      'روح عا صفحة الاعدادات',
      'افتح الاعدادت',
    ]) {
      expect(parse(t)?.destination, AppDestination.settings, reason: t);
    }
    expect(parse('روح على محمد'), isNull);
    expect(parse('افتح فاتورة محمد'), isNull);
  });

  test('"read me X" is not "read the screen"', () {
    for (final t in ['اقرالي فاتورة محمد', 'اقرالي اسم العميل', 'اقرأ لي آخر فاتورة']) {
      expect(parse(t), isNull, reason: t);
      expect(VoiceCommandRouter.isReadRequest(ArabicText.normalize(t)), isTrue, reason: t);
    }
    expect(parse('اقرالي')?.type, VoiceActionType.readScreen);
    expect(parse('اقرأ الشاشة')?.type, VoiceActionType.readScreen);
    expect(VoiceCommandRouter.isReadRequest(ArabicText.normalize('أضف عميل اسمه سارة')), isFalse);
  });

  test('spoken lock code', () {
    expect(ArabicText.spokenDigits('واحد اثنين ثلاثة أربعة'), '1234');
    expect(ArabicText.spokenDigits('تسعة، صفر، تلاته وخمسة.'), '9035');
    expect(ArabicText.spokenDigits('1 2 3 4'), '1234');
    expect(ArabicText.spokenDigits('١٢٣٤'), '1234');
    expect(ArabicText.spokenDigits('افتح العملاء'), isNull);
  });

  testWidgets('a wrong lock code keeps the dialog open with the reason', (tester) async {
    VoiceprintSecret? result;
    final tried = <String?>[];
    await tester.pumpWidget(MaterialApp(
      home: Builder(
        builder: (context) => TextButton(
          onPressed: () async => result = await askVoiceprintUnlock(
            context,
            title: 'حذف',
            action: 'احذف',
            hasPin: true,
            onUnlock: (s) async {
              tried.add(s.pin);
              if (s.pin != '1234') throw Exception('رمز القفل غير صحيح');
            },
          ),
          child: const Text('فتح'),
        ),
      ),
    ));
    await tester.tap(find.text('فتح'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), '9999');
    await tester.tap(find.text('احذف'));
    await tester.pumpAndSettle();
    expect(find.text('رمز القفل غير صحيح'), findsOneWidget);
    expect(result, isNull);

    await tester.enterText(find.byType(TextField), '1234');
    await tester.tap(find.text('احذف'));
    await tester.pumpAndSettle();
    expect(find.byType(AlertDialog), findsNothing);
    expect(result?.pin, '1234');
    expect(tried, ['9999', '1234']);
  });
}
