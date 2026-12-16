/// Numbers as Arabic words, so every voice reads them the same way:
/// 1550000 → "مليون وخمسمئة وخمسون ألف".
class ArabicNumbers {
  static const _masculine = [
    '', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة',
  ];
  static const _feminine = [
    '', 'واحدة', 'اثنتان', 'ثلاث', 'أربع', 'خمس', 'ست', 'سبع', 'ثمان', 'تسع', 'عشر',
  ];
  static const _tens = [
    '', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون',
  ];
  static const _hundreds = [
    '', 'مئة', 'مئتان', 'ثلاثمئة', 'أربعمئة', 'خمسمئة', 'ستمئة', 'سبعمئة', 'ثمانمئة', 'تسعمئة',
  ];
  static const _digits = [
    'صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة',
  ];

  /// one, two, 3–10, 11 and more
  static const _scales = [
    ['مليار', 'ملياران', 'مليارات', 'مليار'],
    ['مليون', 'مليونان', 'ملايين', 'مليون'],
    ['ألف', 'ألفان', 'آلاف', 'ألف'],
  ];

  /// [feminine]: the counted word is feminine (ليرة، فاتورة، قطعة).
  static String words(int n, {bool feminine = false}) {
    if (n < 0) return 'ناقص ${words(-n, feminine: feminine)}';
    if (n == 0) return 'صفر';
    if (n >= 1000000000000) return spell('$n');

    final parts = <String>[];
    var rest = n;
    var size = 1000000000;
    for (final scale in _scales) {
      final count = rest ~/ size;
      rest %= size;
      size ~/= 1000;
      if (count == 0) continue;
      parts.add(switch (count) {
        1 => scale[0],
        2 => scale[1],
        _ => '${_below1000(count, false)} ${count <= 10 ? scale[2] : scale[3]}',
      });
    }
    if (rest > 0) parts.add(_below1000(rest, feminine));
    return parts.join(' و');
  }

  static String _below1000(int n, bool feminine) {
    final units = feminine ? _feminine : _masculine;
    final parts = <String>[];
    if (n >= 100) parts.add(_hundreds[n ~/ 100]);
    final r = n % 100;
    if (r > 0 && r <= 10) {
      parts.add(r == 10 && feminine ? 'عشر' : units[r]);
    } else if (r > 10 && r < 20) {
      parts.add(switch (r) {
        11 => feminine ? 'إحدى عشرة' : 'أحد عشر',
        12 => feminine ? 'اثنتا عشرة' : 'اثنا عشر',
        _ => '${units[r - 10]} ${feminine ? 'عشرة' : 'عشر'}',
      });
    } else if (r >= 20) {
      if (r % 10 > 0) parts.add(units[r % 10]);
      parts.add(_tens[r ~/ 10]);
    }
    return parts.join(' و');
  }

  /// Digit by digit, for phone numbers.
  static String spell(String digits) => digits
      .split('')
      .map((d) => int.tryParse(d))
      .whereType<int>()
      .map((d) => _digits[d])
      .join('، ');
}
