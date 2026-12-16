/// Arabic text helpers for matching spoken commands.
///
/// Whisper output varies a lot (hamza forms, taa marbuta, diacritics,
/// punctuation), so every comparison is done on a normalized form.
class ArabicText {
  static final _diacritics = RegExp(r'[ؐ-ًؚ-ٰٟۖ-ۭـ]');
  static final _punctuation = RegExp(r'''[.,!?؟،؛:;"'«»()\[\]{}\-_…]''');
  static final _spaces = RegExp(r'\s+');
  static final _repeatedLetter = RegExp(r'([ء-ي])\1+');

  static String normalize(String input) {
    var s = input.toLowerCase().replaceAll(_diacritics, '');
    s = s
        .replaceAll(RegExp('[أإآٱ]'), 'ا')
        .replaceAll('ة', 'ه')
        .replaceAll('ى', 'ي')
        .replaceAll('ؤ', 'و')
        .replaceAll('ئ', 'ي');
    s = s.replaceAll(_punctuation, ' ');
    // Whisper sometimes stretches letters ("العملاءءء"); collapse Arabic repeats.
    s = s.replaceAllMapped(_repeatedLetter, (m) => m[1]!);
    return s.replaceAll(_spaces, ' ').trim();
  }

  static const _spokenDigits = {
    'صفر': 0, 'زيرو': 0,
    'واحد': 1, 'واحده': 1, 'وحده': 1,
    'اثنان': 2, 'اثنين': 2, 'اتنين': 2, 'تنين': 2, 'ثنين': 2, 'اثنتان': 2,
    'ثلاثه': 3, 'ثلاث': 3, 'تلاته': 3, 'تلات': 3,
    'اربعه': 4, 'اربع': 4,
    'خمسه': 5, 'خمس': 5,
    'سته': 6, 'ست': 6,
    'سبعه': 7, 'سبع': 7,
    'ثمانيه': 8, 'ثمان': 8, 'ثماني': 8, 'تمانيه': 8, 'تمان': 8, 'تمنيه': 8,
    'تسعه': 9, 'تسع': 9,
  };

  /// A code said digit by digit ("واحد اثنين ثلاثة أربعة" or "1 2 3 4").
  /// Null if anything else was said.
  static String? spokenDigits(String text) {
    final latin = text.replaceAllMapped(
      RegExp('[٠-٩]'),
      (m) => '${'٠١٢٣٤٥٦٧٨٩'.indexOf(m[0]!)}',
    );
    final out = StringBuffer();
    for (final w in normalize(latin).split(' ')) {
      if (w.isEmpty || w == 'و' || w == 'رمز' || w == 'الرمز') continue;
      final digit = _spokenDigits[w] ??
          (w.startsWith('و') ? _spokenDigits[w.substring(1)] : null);
      if (digit != null) {
        out.write(digit);
      } else if (RegExp(r'^\d+$').hasMatch(w)) {
        out.write(w);
      } else {
        return null;
      }
    }
    return out.isEmpty ? null : out.toString();
  }

  static int wordCount(String normalized) =>
      normalized.isEmpty ? 0 : normalized.split(' ').length;

  /// Whisper is known to "hear" these phrases in silence or background noise.
  static const _hallucinations = [
    'ترجمه نانسي قنقر',
    'اشتركوا في القناه',
    'اشترك في القناه',
    'شكرا للمشاهده',
    'موسيقى',
    'نانسي قنقر',
    'subtitles',
    'thank you',
  ];

  static bool isLikelyNoise(String normalized) {
    if (normalized.length < 2) return true;
    return _hallucinations.any(normalized.contains);
  }
}
