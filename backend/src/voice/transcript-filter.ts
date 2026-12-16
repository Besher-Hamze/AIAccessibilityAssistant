/**
 * Speech models sometimes "hear" words in noise: they repeat the vocabulary
 * they were primed with, or loop one phrase. Such text must never become a
 * command.
 */

export const APP_KEYWORDS = [
  'العملاء',
  'الفواتير',
  'المنتجات',
  'الإعدادات',
  'الرئيسية',
  'التحليلات',
  'ملخص المحاسبة',
  'فاتورة',
  'مدفوعة',
  'معلقة',
  'مسودة',
  'ملغاة',
  'المخزون',
  'تقرير',
  'كشف حساب',
  'انزل لتحت',
  'اطلع لفوق',
  'ارجع',
  'اقرأ الشاشة',
  'اسكت',
  'الغي',
  'يا مساعد',
];

function normWords(text: string): string[] {
  return text
    .replace(/[ً-ْـ]/g, '')
    .replace(/[إأآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export function isHallucination(text: string, vocabulary: string[] = APP_KEYWORDS): boolean {
  const words = normWords(text);
  if (words.length >= 8) {
    const known = new Set(normWords(vocabulary.join(' ')));
    const inVocab = words.filter((w) => known.has(w)).length / words.length;
    if (inVocab >= 0.85) return true;
  }
  if (words.length >= 6) {
    const counts = new Map<string, number>();
    for (let i = 0; i < words.length - 1; i++) {
      const key = `${words[i]} ${words[i + 1]}`;
      const n = (counts.get(key) ?? 0) + 1;
      if (n >= 3) return true;
      counts.set(key, n);
    }
  }
  return false;
}
