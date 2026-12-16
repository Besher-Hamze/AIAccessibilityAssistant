/** Same name however it was typed or transcribed: hamza, taa marbuta, spaces, dots. */
export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Why [name] cannot be added next to [existing] names, or null if it can.
 * A bare first name is refused when someone with that first name exists:
 * "فاتورة محمد" could then mean either of them.
 */
export function nameConflict(name: string, existing: string[]): string | null {
  const wanted = normalizeName(name);
  if (!wanted) return 'اسم العميل مطلوب';
  const same = existing.find((e) => normalizeName(e) === wanted);
  if (same) {
    return `العميل «${same}» موجود مسبقاً. أضف الكنية أو اسم الأب للتمييز بينهما.`;
  }
  if (!wanted.includes(' ')) {
    const namesake = existing.find(
      (e) => normalizeName(e).split(' ')[0] === wanted,
    );
    if (namesake) {
      return `يوجد عميل بالاسم نفسه: «${namesake}». أضف كنية العميل الجديد.`;
    }
  }
  return null;
}
