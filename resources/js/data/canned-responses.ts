export interface CannedResponseItem {
    id: string;
    title: string;
    titleAr: string;
    category: 'general' | 'shipping' | 'returns' | 'refunds' | 'disputes';
    en: string;
    ar: string;
}

export const CANNED_RESPONSES: CannedResponseItem[] = [
    {
        id: 'greet',
        title: 'Greeting & Welcome',
        titleAr: 'ترحيب واستقبال',
        category: 'general',
        en: 'Hello {customer_name}! Thank you for reaching out to our Customer Service team. How can I assist you today?',
        ar: 'مرحباً {customer_name}! شكراً لتواصلك مع فريق خدمة العملاء. كيف يمكنني مساعدتك اليوم؟',
    },
    {
        id: 'investigating',
        title: 'Investigating Inquiry',
        titleAr: 'جاري فحص الاستفسار',
        category: 'general',
        en: 'Thank you for providing the details. I am currently reviewing your inquiry and will update you shortly.',
        ar: 'شكراً لمشاركتنا التفاصيل. أقوم حالياً بمراجعة استفسارك وسأوافيك بالتحديث خلال دقائق.',
    },
    {
        id: 'tracking_info',
        title: 'Order Tracking & Shipment',
        titleAr: 'تتبع الطلب والشحنة',
        category: 'shipping',
        en: 'Your order #{order_number} has been shipped and is currently in transit. You can track live courier milestones in your order details page.',
        ar: 'تم شحن طلبك #{order_number} وهو حالياً في طريقه إليك. يمكنك متابعة خط سير الشحنة من صفحة تفاصيل الطلب.',
    },
    {
        id: 'delivery_delay_apology',
        title: 'Delivery Delay Apology',
        titleAr: 'اعتذار عن تأخر التوصيل',
        category: 'shipping',
        en: 'We sincerely apologize for the unexpected delivery delay regarding order #{order_number}. We have contacted the carrier to expedite delivery.',
        ar: 'نعتذر بشدة عن التأخير غير المتوقع في توصيل الطلب #{order_number}. لقد تواصلنا مع شركة الشحن لتسريع التسليم بأسرع وقت.',
    },
    {
        id: 'address_updated',
        title: 'Shipping Address Updated',
        titleAr: 'تم تحديث عنوان التوصيل',
        category: 'shipping',
        en: 'We have successfully updated your shipping delivery address for order #{order_number}. The package will be routed to your new destination.',
        ar: 'تم تحديث عنوان التوصيل بنجاح للطلب #{order_number}. سيتم توجيه الشحنة إلى عنوانك الجديد.',
    },
    {
        id: 'request_proof',
        title: 'Request Photos / Evidence',
        titleAr: 'طلب صور أو إثبات',
        category: 'returns',
        en: 'To help us process this promptly, could you please attach a clear photo of the received item and outer parcel label?',
        ar: 'لمساعدتنا في معالجة طلبك على الفور، هل يمكنك تزويدنا بصورة واضحة للمنتج المستلم وملصق الشحنة الخارجي؟',
    },
    {
        id: 'return_approved',
        title: 'Return Request Approved',
        titleAr: 'اعتماد طلب الإرجاع',
        category: 'returns',
        en: 'Your return request has been approved. The courier will contact you soon to arrange pickup of the item.',
        ar: 'تمت الموافقة على طلب الإرجاع الخاص بك. سيتواصل معك مندوب شركة الشحن قريباً لاستلام المنتج.',
    },
    {
        id: 'wallet_refund_issued',
        title: 'Wallet Credit Processed',
        titleAr: 'تم إيداع رصيد بالمحفظة',
        category: 'refunds',
        en: 'A refund has been credited directly to your store wallet balance. You can use it immediately for future purchases or review it in your wallet page.',
        ar: 'تم إيداع مبلغ الاسترداد مباشرة في رصيد محفظتك بالمتجر. يمكنك استخدامه فوراً في مشترياتك القادمة أو الاطلاع عليه في صفحة المحفظة.',
    },
    {
        id: 'goodwill_requested',
        title: 'Goodwill Credit Requested',
        titleAr: 'طلب رصيد تعويضي',
        category: 'refunds',
        en: 'As a gesture of goodwill for this inconvenience, we have requested an apology wallet credit on your behalf, pending final authorization.',
        ar: 'تقديراً لتجربتك واعتذاراً عن أي إزعاج، قمنا بطلب رصيد تعويضي يضاف إلى محفظتك وهو بانتظار الاعتماد النهائي.',
    },
    {
        id: 'vendor_escalated',
        title: 'Escalated to Merchant Store',
        titleAr: 'تصعيد إلى إدارة المتجر',
        category: 'disputes',
        en: 'We have escalated this matter directly to the merchant store management to resolve your issue as quickly as possible.',
        ar: 'لقد قمنا بتصعيد هذه المسألة مباشرة إلى إدارة المتجر والتاجر لمعالجة طلبك في أقرب وقت.',
    },
    {
        id: 'farewell_resolved',
        title: 'Closing / Ticket Resolved',
        titleAr: 'إغلاق / حل التذكرة',
        category: 'general',
        en: 'Your inquiry has been addressed. If you have any further questions, please do not hesitate to reach out. Have a wonderful day!',
        ar: 'تمت معالجة استفسارك بنجاح. إذا كان لديك أي سؤال آخر، يسعدنا دائماً تقديم المساعدة. نتمنى لك يوماً سعيداً!',
    },
];
