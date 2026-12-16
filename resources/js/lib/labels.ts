/**
 * Shared bilingual (English / Arabic) formatters for backend enum codes,
 * statuses, payment methods, return reasons, and variant attributes.
 */

const STATUS_LABELS: Record<string, { en: string; ar: string }> = {
    pending: { en: 'Pending', ar: 'قيد الانتظار' },
    processing: { en: 'Processing', ar: 'قيد المعالجة' },
    shipped: { en: 'Shipped', ar: 'تم الشحن' },
    in_transit: { en: 'In Transit', ar: 'في الطريق' },
    out_for_delivery: { en: 'Out for Delivery', ar: 'خارج للتوصيل' },
    delivered: { en: 'Delivered', ar: 'تم التوصيل' },
    completed: { en: 'Completed', ar: 'مكتمل' },
    cancelled: { en: 'Cancelled', ar: 'ملغي' },
    canceled: { en: 'Cancelled', ar: 'ملغي' },
    paid: { en: 'Paid', ar: 'مدفوع' },
    unpaid: { en: 'Unpaid', ar: 'غير مدفوع' },
    refunded: { en: 'Refunded', ar: 'مسترد' },
    partially_refunded: { en: 'Partially Refunded', ar: 'مسترد جزئياً' },
    open: { en: 'Open', ar: 'مفتوح' },
    in_progress: { en: 'In Progress', ar: 'قيد التنفيذ' },
    under_review: { en: 'Under Review', ar: 'قيد المراجعة' },
    requested: { en: 'Requested', ar: 'مطلوب' },
    approved: { en: 'Approved', ar: 'موافق عليه' },
    rejected: { en: 'Rejected', ar: 'مرفوض' },
    resolved: { en: 'Resolved', ar: 'تم الحل' },
    closed: { en: 'Closed', ar: 'مغلق' },
    escalated: { en: 'Escalated', ar: 'تم التصعيد' },
    escalated_to_admin: { en: 'Escalated to Admin', ar: 'مُصعّد للإدارة' },
    pickup_scheduled: { en: 'Pickup Scheduled', ar: 'تم جدولة الاستلام' },
    picked_up: { en: 'Picked Up', ar: 'تم الاستلام من العميل' },
    received: { en: 'Received', ar: 'تم الاستلام' },
    failed: { en: 'Failed', ar: 'فشل' },
    active: { en: 'Active', ar: 'نشط' },
    inactive: { en: 'Inactive', ar: 'غير نشط' },
    draft: { en: 'Draft', ar: 'مسودة' },
    published: { en: 'Published', ar: 'منشور' },
    suspended: { en: 'Suspended', ar: 'موقوف' },
    suspended_by_admin: { en: 'Suspended by Admin', ar: 'موقوف من الإدارة' },
};

const PAYMENT_METHOD_LABELS: Record<string, { en: string; ar: string }> = {
    cod: { en: 'Cash on Delivery', ar: 'الدفع عند الاستلام' },
    cash_on_delivery: { en: 'Cash on Delivery', ar: 'الدفع عند الاستلام' },
    stripe: { en: 'Credit / Debit Card (Stripe)', ar: 'بطاقة ائتمان / مدى (Stripe)' },
    card: { en: 'Credit / Debit Card', ar: 'بطاقة ائتمانية' },
    credit_card: { en: 'Credit Card', ar: 'بطاقة ائتمانية' },
    wallet: { en: 'Store Wallet', ar: 'محفظة المتجر' },
    bank_transfer: { en: 'Bank Transfer', ar: 'تحويل بنكي' },
    wire_transfer: { en: 'Wire Transfer', ar: 'حوالة بنكية' },
    wise: { en: 'Wise', ar: 'وايز (Wise)' },
    crypto_usdt: { en: 'Crypto USDT', ar: 'محفظة USDT' },
    paypal: { en: 'PayPal', ar: 'باي بال (PayPal)' },
    mada: { en: 'Mada', ar: 'مدى' },
    apple_pay: { en: 'Apple Pay', ar: 'Apple Pay' },
    stc_pay: { en: 'STC Pay', ar: 'STC Pay' },
};

const RETURN_REASON_LABELS: Record<string, { en: string; ar: string }> = {
    defective: { en: 'Defective / Not working', ar: 'منتج تالف أو لا يعمل' },
    damaged: { en: 'Damaged in transit', ar: 'تضرر أثناء الشحن' },
    damaged_on_arrival: { en: 'Damaged on arrival', ar: 'وصل تالفاً' },
    damaged_or_defective: { en: 'Damaged or Defective', ar: 'المنتج تالف أو معيب' },
    wrong_item: { en: 'Wrong item received', ar: 'استلمت منتجاً خاطئاً' },
    not_as_described: { en: 'Not as described', ar: 'مختلف عن الوصف' },
    missing_parts: { en: 'Missing parts or accessories', ar: 'نقص في الملحقات أو القطع' },
    changed_mind: { en: 'Changed my mind', ar: 'تغيير الرأي' },
    no_longer_needed: { en: 'No longer needed', ar: 'لم تعد هناك حاجة للمنتج' },
    size_fit_issue: { en: 'Size or fit issue', ar: 'مشكلة في المقاس أو الملاءمة' },
    quality_issue: { en: 'Quality not satisfactory', ar: 'جودة غير مرضية' },
    late_delivery: { en: 'Delivered too late', ar: 'تأخر التوصيل' },
    other: { en: 'Other reason', ar: 'سبب آخر' },
};

const RESOLUTION_LABELS: Record<string, { en: string; ar: string }> = {
    wallet_credit: { en: 'Store Wallet Credit', ar: 'رصيد في محفظة المتجر' },
    wallet: { en: 'Store Wallet', ar: 'محفظة المتجر' },
    refund: { en: 'Refund', ar: 'استرداد مالي' },
    original_payment: { en: 'Original Payment Method', ar: 'وسيلة الدفع الأصلية' },
    replacement: { en: 'Replacement Item', ar: 'استبدال المنتج' },
    exchange: { en: 'Exchange', ar: 'استبدال' },
    store_credit: { en: 'Store Credit', ar: 'رصيد متجر' },
    partial_refund: { en: 'Partial Refund', ar: 'استرداد جزئي' },
    full_refund: { en: 'Full Refund', ar: 'استرداد كامل' },
};

const PAYOUT_KEY_LABELS: Record<string, { en: string; ar: string }> = {
    account_name: { en: 'Account Name', ar: 'اسم صاحب الحساب' },
    account_number_or_iban: { en: 'Account / IBAN', ar: 'رقم الحساب / الآيبان' },
    bank_name_or_platform: { en: 'Bank / Platform', ar: 'البنك / المنصة' },
    swift_or_routing: { en: 'SWIFT / Routing', ar: 'رمز سويفت / التوجيه' },
    paypal_email: { en: 'PayPal Email', ar: 'بريد باي بال' },
    bank_name: { en: 'Bank Name', ar: 'اسم البنك' },
    iban: { en: 'IBAN', ar: 'رقم الآيبان' },
    account_number: { en: 'Account Number', ar: 'رقم الحساب' },
    routing_number: { en: 'Routing Number', ar: 'رمز التوجيه' },
};

const TIER_LABELS: Record<string, { en: string; ar: string }> = {
    bronze: { en: 'Bronze', ar: 'برونزي' },
    silver: { en: 'Silver', ar: 'فضي' },
    gold: { en: 'Gold', ar: 'ذهبي' },
    platinum: { en: 'Platinum', ar: 'بلاتيني' },
    vip: { en: 'VIP', ar: 'كبار الشخصيات' },
    diamond: { en: 'Diamond', ar: 'ماسي' },
};

const ROLE_LABELS: Record<string, { en: string; ar: string }> = {
    admin: { en: 'Admin', ar: 'مشرف' },
    vendor: { en: 'Vendor', ar: 'تاجر' },
    customer: { en: 'Customer', ar: 'عميل' },
    cs: { en: 'CS Agent', ar: 'خدمة العملاء' },
    customer_service: { en: 'Customer Service', ar: 'خدمة العملاء' },
    system: { en: 'System', ar: 'النظام' },
};

const VARIANT_KEY_LABELS: Record<string, { en: string; ar: string }> = {
    color: { en: 'Color', ar: 'اللون' },
    colour: { en: 'Color', ar: 'اللون' },
    size: { en: 'Size', ar: 'المقاس' },
    storage: { en: 'Storage', ar: 'السعة التخزينية' },
    configuration: { en: 'Configuration', ar: 'المواصفات' },
    config: { en: 'Configuration', ar: 'المواصفات' },
    capacity: { en: 'Capacity', ar: 'السعة' },
    material: { en: 'Material', ar: 'الخامة' },
    style: { en: 'Style', ar: 'النمط' },
    ram: { en: 'RAM', ar: 'الذاكرة' },
    model: { en: 'Model', ar: 'الموديل' },
};

const VARIANT_VALUE_LABELS: Record<string, { en: string; ar: string }> = {
    black: { en: 'Black', ar: 'أسود' },
    white: { en: 'White', ar: 'أبيض' },
    silver: { en: 'Silver', ar: 'فضي' },
    gold: { en: 'Gold', ar: 'ذهبي' },
    red: { en: 'Red', ar: 'أحمر' },
    blue: { en: 'Blue', ar: 'أزرق' },
    green: { en: 'Green', ar: 'أخضر' },
    gray: { en: 'Gray', ar: 'رمادي' },
    grey: { en: 'Gray', ar: 'رمادي' },
    navy: { en: 'Navy', ar: 'كحلي' },
    purple: { en: 'Purple', ar: 'بنفسجي' },
    pink: { en: 'Pink', ar: 'وردي' },
    orange: { en: 'Orange', ar: 'برتقالي' },
    yellow: { en: 'Yellow', ar: 'أصفر' },
    brown: { en: 'Brown', ar: 'بني' },
    beige: { en: 'Beige', ar: 'بيج' },
    small: { en: 'Small', ar: 'صغير' },
    medium: { en: 'Medium', ar: 'متوسط' },
    large: { en: 'Large', ar: 'كبير' },
    standard: { en: 'Standard', ar: 'قياسي' },
};

const AUDIT_ACTION_LABELS: Record<string, { en: string; ar: string }> = {
    'order.created': { en: 'Order Created', ar: 'إنشاء طلب' },
    'order.updated': { en: 'Order Updated', ar: 'تحديث طلب' },
    'order.cancelled': { en: 'Order Cancelled', ar: 'إلغاء طلب' },
    'order.delivered': { en: 'Order Delivered', ar: 'تسليم طلب' },
    'order.shipped': { en: 'Order Shipped', ar: 'شحن طلب' },
    'order.address_updated': { en: 'Shipping Address Updated', ar: 'تحديث عنوان الشحن' },
    'order.status.updated': { en: 'Order Status Updated', ar: 'تحديث حالة الطلب' },
    'dispute.opened': { en: 'Dispute Opened', ar: 'فتح نزاع' },
    'dispute.resolved': { en: 'Dispute Resolved', ar: 'حل نزاع' },
    'dispute.escalated': { en: 'Dispute Escalated', ar: 'تصعيد نزاع' },
    'return.requested': { en: 'Return Requested', ar: 'طلب إرجاع' },
    'return.approved': { en: 'Return Approved', ar: 'الموافقة على إرجاع' },
    'return.rejected': { en: 'Return Rejected', ar: 'رفض إرجاع' },
    'payout.requested': { en: 'Payout Requested', ar: 'طلب سحب أرباح' },
    'payout.approved': { en: 'Payout Approved', ar: 'الموافقة على سحب أرباح' },
    'payout.rejected': { en: 'Payout Rejected', ar: 'رفض سحب أرباح' },
    'product.created': { en: 'Product Created', ar: 'إضافة منتج' },
    'product.updated': { en: 'Product Updated', ar: 'تحديث منتج' },
    'product.approved': { en: 'Product Approved', ar: 'اعتماد منتج' },
    'product.rejected': { en: 'Product Rejected', ar: 'رفض منتج' },
    'store.approved': { en: 'Store Approved', ar: 'اعتماد متجر' },
    'store.suspended': { en: 'Store Suspended', ar: 'إيقاف متجر' },
    'vendor.approved': { en: 'Vendor Approved', ar: 'اعتماد التاجر' },
    'settings.updated': { en: 'Settings Updated', ar: 'تحديث الإعدادات' },
    'coupon.created': { en: 'Coupon Created', ar: 'إنشاء كوبون' },
    'created.flash.deal': { en: 'Created Flash Deal', ar: 'إنشاء عرض خاطف' },
    'goodwill.requested': { en: 'Goodwill Credit Requested', ar: 'طلب رصيد تعويضي' },
    'goodwill.approved': { en: 'Goodwill Credit Approved', ar: 'اعتماد رصيد تعويضي' },
    'goodwill.credit.approved': { en: 'Goodwill Credit Approved', ar: 'اعتماد رصيد تعويضي' },
    'goodwill.rejected': { en: 'Goodwill Credit Rejected', ar: 'رفض رصيد تعويضي' },
    'updated.store.commission': { en: 'Updated Store Commission', ar: 'تحديث نسبة عمولة المتجر' },
};

const CARRIER_SERVICE_LABELS: Record<string, { en: string; ar: string }> = {
    express_priority: { en: 'Express Priority', ar: 'أولوية التوصيل السريع' },
    express_international: { en: 'Express International', ar: 'شحن دولي سريع' },
    international_air_express: { en: 'International Air Express', ar: 'شحن جوي دولي سريع' },
    standard_ground: { en: 'Standard Ground', ar: 'شحن بري قياسي' },
    same_day: { en: 'Same Day Delivery', ar: 'توصيل في نفس اليوم' },
    next_day: { en: 'Next Day Delivery', ar: 'توصيل في اليوم التالي' },
};

function lookupLabel(
    dict: Record<string, { en: string; ar: string }>,
    raw: string | null | undefined,
    isRtl: boolean,
): string {
    if (!raw) return '';
    const key = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
    const hit = dict[key];
    if (hit) {
        return isRtl ? hit.ar : hit.en;
    }
    return raw.replace(/[_.-]+/g, ' ');
}

export function translateStatus(status: string | null | undefined, isRtl: boolean): string {
    return lookupLabel(STATUS_LABELS, status, isRtl);
}

export function translatePaymentMethod(method: string | null | undefined, isRtl: boolean): string {
    return lookupLabel(PAYMENT_METHOD_LABELS, method, isRtl);
}

export function translateReturnReason(reason: string | null | undefined, isRtl: boolean): string {
    return lookupLabel(RETURN_REASON_LABELS, reason, isRtl);
}

export function translateResolution(resolution: string | null | undefined, isRtl: boolean): string {
    return lookupLabel(RESOLUTION_LABELS, resolution, isRtl);
}

export function translatePayoutKey(key: string | null | undefined, isRtl: boolean): string {
    return lookupLabel(PAYOUT_KEY_LABELS, key, isRtl);
}

export function translateLoyaltyTier(tier: string | null | undefined, isRtl: boolean): string {
    return lookupLabel(TIER_LABELS, tier, isRtl);
}

export function translateRole(role: string | null | undefined, isRtl: boolean): string {
    return lookupLabel(ROLE_LABELS, role, isRtl);
}

export function translateVariantKey(key: string | null | undefined, isRtl: boolean): string {
    return lookupLabel(VARIANT_KEY_LABELS, key, isRtl);
}

export function translateVariantValue(val: string | null | undefined, isRtl: boolean): string {
    if (!val) return '';
    const key = val.trim().toLowerCase();
    const hit = VARIANT_VALUE_LABELS[key];
    return hit ? (isRtl ? hit.ar : hit.en) : val;
}

export function translateAuditAction(action: string | null | undefined, isRtl: boolean): string {
    if (!action) return '';
    const norm = action.trim().toLowerCase().replace(/[\s_-]+/g, '.');
    const hit = AUDIT_ACTION_LABELS[norm] || AUDIT_ACTION_LABELS[action.trim().toLowerCase()];
    if (hit) {
        return isRtl ? hit.ar : hit.en;
    }
    return action.replace(/[_.-]+/g, ' ');
}

export function translateCarrierService(service: string | null | undefined, isRtl: boolean): string {
    return lookupLabel(CARRIER_SERVICE_LABELS, service, isRtl);
}
