import 'arabic_numbers.dart';

const _months = [
  'كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران',
  'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول',
];

const _statuses = {
  'PAID': 'مدفوعة',
  'PENDING': 'معلقة',
  'DRAFT': 'مسودة',
  'CANCELLED': 'ملغاة',
};

/// Turns assistant text into what should be *said*: amounts, dates and phone
/// numbers become Arabic words, and codes and symbols are not spelled out.
String sanitizeForSpeech(String input) {
  var text = input.replaceAllMapped(
    RegExp('[٠-٩]'),
    (m) => '${'٠١٢٣٤٥٦٧٨٩'.indexOf(m[0]!)}',
  );

  // Markdown / emphasis markers
  text = text.replaceAll(RegExp(r'[*_`#]+(?![A-Za-z0-9])'), ' ');

  // Invoice codes: INV-SEED-002 → "رقم 2"
  text = text.replaceAllMapped(
    RegExp(r'(?:رقم\s*)?\bINV[-_A-Za-z]*?0*(\d+)\b', caseSensitive: false),
    (m) => 'رقم ${m[1]}',
  );

  text = text.replaceAllMapped(
    RegExp(r'\b(PAID|PENDING|DRAFT|CANCELLED)\b'),
    (m) => _statuses[m[1]]!,
  );
  text = text.replaceAll(RegExp(r'ل\.\s*س\.?'), 'ليرة');

  text = text.replaceAllMapped(
    RegExp(r'\b((?:19|20)\d{2})[-/](\d{1,2})(?:[-/](\d{1,2}))?\b(?:T[\d:.]+Z?)?'),
    (m) {
      final month = int.parse(m[2]!);
      if (month < 1 || month > 12) return m[0]!;
      final day = m[3] == null ? '' : '${ArabicNumbers.words(int.parse(m[3]!))} ';
      return '$day${_months[month - 1]} ${ArabicNumbers.words(int.parse(m[1]!))}';
    },
  );

  // Phone numbers: digit by digit.
  text = text.replaceAllMapped(
    RegExp(r'(?<![\d.,])(?:\+\d{8,15}|0\d{6,14})(?!\d)'),
    (m) => ArabicNumbers.spell(m[0]!),
  );

  // Everything else: 1,550,000 / 1550000 / 12.5
  text = text.replaceAllMapped(
    RegExp(r'(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(?=(\s+[ء-ي]+)?)'),
    (m) {
      final whole = int.tryParse(m[1]!.replaceAll(',', ''));
      if (whole == null) return ArabicNumbers.spell(m[1]!);
      final fraction = int.tryParse(m[2] ?? '') ?? 0;
      final words = ArabicNumbers.words(whole, feminine: _isFeminine(m[3]));
      return fraction == 0 ? words : '$words فاصلة ${ArabicNumbers.words(fraction)}';
    },
  );

  // Collapse whitespace / leftover punctuation clusters
  text = text.replaceAll(RegExp(r'[|•·]+'), ' ');
  return text.replaceAll(RegExp(r'\s{2,}'), ' ').trim();
}

bool _isFeminine(String? nextWord) {
  final w = nextWord?.trim() ?? '';
  return w.endsWith('ة') || const {'فواتير', 'قطع', 'ليرات', 'عمليات'}.contains(w);
}
