import { isReadRequest } from '../ai/intent-router';
import { nameConflict } from './customer-name';

describe('nameConflict', () => {
  const existing = ['محمد الأحمد', 'خالد الدمشقي', 'سارة'];

  it('refuses the same name in any spelling', () => {
    expect(nameConflict('محمد الأحمد', existing)).toContain('موجود');
    expect(nameConflict(' محمد  الاحمد. ', existing)).toContain('موجود');
    expect(nameConflict('ساره', existing)).toContain('موجود');
  });

  it('asks for a family name when only a taken first name is given', () => {
    expect(nameConflict('خالد', existing)).toContain('كنية');
  });

  it('accepts a different family name or a new first name', () => {
    expect(nameConflict('محمد الخوري', existing)).toBeNull();
    expect(nameConflict('سارة الحسن', existing)).toBeNull();
    expect(nameConflict('ليلى', existing)).toBeNull();
  });
});

describe('isReadRequest', () => {
  it('recognizes requests to read something', () => {
    for (const t of ['اقرالي فاتورة محمد', 'اقرأ لي اسم العميل', 'بدي تقرالي آخر فاتورة']) {
      expect(isReadRequest(t)).toBe(true);
    }
  });
  it('ignores other requests', () => {
    for (const t of ['أضف عميل اسمه سارة', 'اعرض الفواتير', 'مين لسا ما دفع']) {
      expect(isReadRequest(t)).toBe(false);
    }
  });
});
