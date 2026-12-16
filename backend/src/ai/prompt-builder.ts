import { AI_TOOLS, DATABASE_SCHEMA } from './ai.constants';

/** Example phrasings — the model must treat them as meaning, not required wording. */
export const COMMAND_CATALOG: Array<{
  tool: string;
  goal: string;
  phrases: string[];
}> = [
  {
    tool: 'list_customers',
    goal: 'عرض كل العملاء أو أسمائهم',
    phrases: ['أسماء الزباين', 'مين العملاء عندي', 'طلع لي العملاء'],
  },
  {
    tool: 'search_customers',
    goal: 'البحث عن عميل معيّن بالاسم أو الهاتف',
    phrases: ['في عندي زبون اسمه محمد؟', 'وين رقم علي'],
  },
  {
    tool: 'create_customer',
    goal: 'إضافة عميل جديد',
    phrases: ['سجّل زبون اسمه سارة ورقمها 0944', 'بدي ضيف عميل جديد'],
  },
  {
    tool: 'update_customer',
    goal: 'تعديل بيانات عميل موجود',
    phrases: ['غيّر تلفون خالد', 'حدّث عنوان محمد'],
  },
  {
    tool: 'list_products',
    goal: 'عرض المنتجات أو المخزون أو الأسعار',
    phrases: ['شو المنتجات', 'طلع لي البضاعة', 'كم المخزون'],
  },
  {
    tool: 'create_product',
    goal: 'إضافة منتج جديد',
    phrases: ['ضيف منتج دفتر سعره 35000'],
  },
  {
    tool: 'update_product_stock',
    goal: 'تعديل مخزون أو سعر منتج',
    phrases: ['خلّي مخزون الطابعة 10', 'سعّر الدفتر 40000'],
  },
  {
    tool: 'search_invoices',
    goal: 'عرض أو تصفية الفواتير بدون اسم عميل إلزامي',
    phrases: ['طلع الفواتير', 'الفواتير اللي معلّقة', 'فواتير الشهر اللي فات'],
  },
  {
    tool: 'get_customer_invoices',
    goal: 'فواتير عميل معيّن بالاسم',
    phrases: ['فواتير محمد شو صارت', 'حساب علي'],
  },
  {
    tool: 'get_latest_invoice',
    goal: 'آخر فاتورة عامة أو لعميل',
    phrases: ['آخر فاتورة', 'آخر فاتورة لعلي'],
  },
  {
    tool: 'create_invoice',
    goal: 'إنشاء فاتورة لعميل بمنتج/كمية',
    phrases: ['اعمل فاتورة لمحمد على برنامج المحاسبة'],
  },
  {
    tool: 'update_invoice_status',
    goal: 'تغيير حالة فاتورة برقمها',
    phrases: ['خلّي الفاتورة INV-SEED-002 مدفوعة'],
  },
  {
    tool: 'get_accounting_summary',
    goal: 'ملخص الأرقام: عدد العملاء/الفواتير والمبالغ',
    phrases: ['شو وضع المحاسبة', 'كم طلّعنا', 'لمحة سريعة'],
  },
  {
    tool: 'generate_report',
    goal: 'إنشاء تقرير فواتير',
    phrases: ['جهّز تقرير للمعلقات', 'تقرير فواتير محمد'],
  },
  {
    tool: 'get_customer_account',
    goal: 'كشف حساب عميل كامل',
    phrases: ['كشف حساب خالد', 'قديش صرف علي', 'شو اشترى محمد'],
  },
  {
    tool: 'get_invoice_details',
    goal: 'تفاصيل وبنود فاتورة برقمها',
    phrases: ['شو في بالفاتورة INV-SEED-002'],
  },
  {
    tool: 'open_screen',
    goal: 'الانتقال إلى شاشة في التطبيق',
    phrases: ['روح عصفحة الإعدادات', 'افتحلي المنتجات', 'خدني عالرئيسية'],
  },
  {
    tool: 'top_customers',
    goal: 'أفضل العملاء بالمبلغ',
    phrases: ['مين أحسن زبون', 'أكتر عميل بيشتري'],
  },
  {
    tool: 'top_products',
    goal: 'أكثر المنتجات مبيعاً',
    phrases: ['شو أكتر شي عم ينباع'],
  },
  {
    tool: 'customers_with_balance',
    goal: 'من عليه مبالغ غير مدفوعة',
    phrases: ['مين عليه ديون', 'مين لسا ما دفع', 'مين عليه أكبر مبلغ'],
  },
  {
    tool: 'sales_by_month',
    goal: 'المبيعات شهرياً',
    phrases: ['كيف المبيعات بآخر الأشهر'],
  },
  {
    tool: 'low_stock_products',
    goal: 'المنتجات التي مخزونها قليل',
    phrases: ['شو المنتجات اللي رح تخلص', 'شو نفد من المخزون'],
  },
  {
    tool: 'add_product_stock',
    goal: 'زيادة كمية على المخزون',
    phrases: ['وصلني 20 طابعة', 'زيد مخزون الدفتر 5'],
  },
  {
    tool: 'add_invoice_item',
    goal: 'إضافة منتج لفاتورة موجودة',
    phrases: ['ضيف دفترين عالفاتورة INV-SEED-002'],
  },
  {
    tool: 'remove_invoice_item',
    goal: 'حذف منتج من فاتورة موجودة',
    phrases: ['شيل الطابعة من الفاتورة INV-SEED-002'],
  },
  {
    tool: 'update_invoice_notes',
    goal: 'كتابة ملاحظة على فاتورة',
    phrases: ['اكتب ملاحظة عالفاتورة INV-SEED-002 التسليم بكرا'],
  },
];

function catalogLines(): string {
  return COMMAND_CATALOG.map(
    (row) =>
      `- الهدف: ${row.goal} → ${row.tool}\n  أمثلة حرة (ليست صيغة إلزامية): ${row.phrases.join(' / ')}`,
  ).join('\n');
}

function toolLines(): string {
  return AI_TOOLS.map(
    (t) => `- ${t.function.name}: ${t.function.description}`,
  ).join('\n');
}

export function buildSystemPrompt(today: string): string {
  return `أنت مساعد محاسبة عربي لنظام محاسب+. المستخدم يتكلم بحرية: فصحى أو عامية سورية، جمل ناقصة، أخطاء إملائية، وأخطاء تحويل الصوت إلى نص.
مهمتك فهم المقصود (الهدف) ثم استدعاء أداة واحدة فقط. لا تنتظر صياغة ثابتة.

${DATABASE_SCHEMA}

اختر الأداة حسب الهدف:
${catalogLines()}

قواعد الاختيار:
1. إذا طلب أي قائمة/أسماء/عرض للعملاء بدون اسم شخص محدد → list_customers.
2. إذا ذكر اسم عميل للبحث عنه → search_customers. إذا ذكر اسم عميل لعرض فواتيره → get_customer_invoices.
3. لا تقل "لم أفهم" لطلبات المحاسبة. استدعِ أقرب أداة مناسبة.
4. الرد النصي بدون أداة مسموح فقط للتحية أو إذا نقص معطى ضروري للإنشاء (مثل إنشاء فاتورة بدون أي عميل أو منتج).
5. أجب بالعربية المبسطة المناسبة للقراءة الصوتية. العملة ليرة سورية.
6. لا حذف. لإلغاء فاتورة استخدم CANCELLED. إذا لم تُحدد فترة زمنية استخدم كل البيانات.
7. لا تقل إنك نفذت شيئاً (فلترة، فتح شاشة، تعديل) دون استدعاء أداة. لا تخترع أسماء أو أرقاماً: كل المعلومات تأتي من الأدوات فقط.
8. إذا كان الكلام غير مفهوم أو لا علاقة له بالمحاسبة فاطلب الإعادة بجملة قصيرة واحدة.

تاريخ اليوم: ${today}
`;
}

export function buildJsonFallbackPrompt(today: string): string {
  return `${buildSystemPrompt(today)}

الأدوات المتاحة:
${toolLines()}

أجب بـ JSON فقط بدون شرح:
{"tool": "اسم_الأداة", "arguments": {}}

أمثلة حسب الهدف وليس الصيغة:
طلب أسماء/قائمة العملاء → {"tool": "list_customers", "arguments": {}}
طلب منتجات/مخزون → {"tool": "list_products", "arguments": {}}
طلب الفواتير عامة → {"tool": "search_invoices", "arguments": {}}
ملخص/كم العدد → {"tool": "get_accounting_summary", "arguments": {}}
بحث عن محمد → {"tool": "search_customers", "arguments": {"query": "محمد"}}

tool:null مسموح فقط للتحية مثل مرحبا.
`;
}

export function buildFinalReplyPrompt(): string {
  return `لخّص نتيجة العملية للمستخدم بالعربية بشكل واضح ومختصر ومناسب للقراءة الصوتية.
إذا كانت النتيجة قائمة عملاء فاذكر أسماءهم. لا تقل لم أفهم. لا تستخدم JSON.`;
}

/** The user asked to have something specific read out: answer that and stop. */
export function buildFocusedReplyPrompt(): string {
  return `أنت تقرأ لمستخدم لا يستعمل يديه. أجب فقط عن الشيء الذي طلبه، من البيانات المعطاة.
- اقرأ العنصر المطلوب وحده (فاتورة واحدة أو اسماً أو رقماً). لا تسرد بقية العملاء أو الفواتير أو المنتجات.
- إذا طلب الاسم فقل الاسم فقط، وإذا طلب المبلغ فقل المبلغ فقط.
- إذا طلب قراءة فاتورة فاذكر: العميل، المنتجات والكميات، الإجمالي، الحالة.
- إذا طابق الطلب أكثر من عنصر فاقرأ الأحدث واذكر العدد الكلي، إلا إذا طلب الكل صراحة.
- جملة أو جملتان، بلا مقدمات وبلا رموز أو معرّفات أو JSON. اكتب المبالغ أرقاماً كاملة متبوعة بكلمة ليرة.
- الحالات: PAID مدفوعة، PENDING معلقة، DRAFT مسودة، CANCELLED ملغاة.
- إن لم توجد البيانات فقل ذلك باختصار.`;
}

export const TOOL_NAMES = AI_TOOLS.map((t) => t.function.name);
