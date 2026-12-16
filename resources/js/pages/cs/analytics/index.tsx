import React from 'react';
import { Head, Link } from '@inertiajs/react';
import PanelLayout from '@/layouts/panel-layout';
import { useLocale } from '@/hooks/use-locale';
import { Button } from '@/components/ui/button';
import {
    BarChart3,
    Star,
    Smile,
    CheckCircle2,
    Clock,
    UserCheck,
    MessageSquare,
    Layers,
    TrendingUp,
    ShieldCheck,
    Flame,
    AlertTriangle,
    ThumbsUp,
} from 'lucide-react';

interface CSAnalyticsProps {
    metrics: {
        csat: {
            average_rating: number;
            total_ratings: number;
            satisfaction_rate: number;
            rating_breakdown: Record<number, number>;
        };
        resolution: {
            total_chats: number;
            resolved_chats: number;
            resolved_this_week: number;
            resolved_this_month: number;
            resolution_rate: number;
        };
        my_performance: {
            total: number;
            resolved: number;
            active: number;
            average_rating: number;
            total_ratings: number;
        };
        categories: { name: string; count: number }[];
        priorities: Record<string, number>;
        recent_feedback: {
            id: number;
            subject: string;
            rating: number;
            feedback?: string | null;
            customer_name: string;
            agent_name: string;
            rated_at: string;
        }[];
        team: {
            online_count: number;
            total_count: number;
        };
    };
}

export default function CSAnalyticsIndex({ metrics }: CSAnalyticsProps) {
    const { t, isRtl } = useLocale();

    const getCategoryLabel = (name: string) => {
        if (!name) return '';
        if (!isRtl) return name.replace(/_/g, ' ');
        const map: Record<string, string> = {
            general: 'عام / استفسار عام',
            order_inquiry: 'استفسار عن الطلبات',
            order: 'الطلبات والمشتريات',
            shipping: 'الشحن والتوصيل',
            return: 'طلبات الإرجاع',
            returns: 'المرتجعات واسترداد الأموال',
            refund: 'استرداد الأموال',
            dispute: 'النزاعات والشكاوى',
            payment: 'المدفوعات والمحفظة',
            product: 'استفسار عن المنتجات',
            account: 'الحساب والأمان',
            technical: 'دعم فني وتقني',
        };
        const key = name.toLowerCase().trim().replace(/[\s-]+/g, '_');
        return map[key] || name.replace(/_/g, ' ');
    };

    return (
        <PanelLayout variant="cs" title={isRtl ? 'تحليلات الأداء ورضا العملاء' : 'Support Performance & CSAT Analytics'}>
            <Head title={isRtl ? 'تحليلات الأداء ورضا العملاء - خدمة العملاء' : 'Performance & CSAT Analytics - Customer Service'} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-2xl font-black tracking-tight text-foreground">
                                {isRtl ? 'تحليلات أداء الدعم ورضا العملاء (CSAT)' : 'Support Performance & CSAT Analytics'}
                            </h1>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                                <Smile className="size-3" />
                                <span>{metrics.csat.satisfaction_rate}% {isRtl ? 'نسبة الرضا' : 'Satisfaction'}</span>
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {isRtl
                                ? 'تقييمات رضا العملاء في الوقت الفعلي، وسرعة إغلاق التذاكر، ومؤشرات أداء فريق خدمة العملاء.'
                                : 'Real-time customer satisfaction ratings, ticket resolution velocity, and team performance metrics.'}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="outline" className="rounded-xl font-bold text-xs gap-2">
                            <Link href="/cs/dashboard">
                                <UserCheck className="size-3.5" />
                                <span>{isRtl ? 'محادثاتي المقبولة' : 'My Accepted Chats'}</span>
                            </Link>
                        </Button>
                        <Button asChild className="rounded-xl font-bold text-xs gap-2">
                            <Link href="/cs/chats">
                                <MessageSquare className="size-3.5" />
                                <span>{isRtl ? 'طابور الدعم العام' : 'All Support Queue'}</span>
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* 1. Top KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                {isRtl ? 'مؤشر رضا العملاء CSAT' : 'CSAT Score'}
                            </span>
                            <div className="size-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                                <Star className="size-4 fill-amber-500" />
                            </div>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-black text-foreground">
                                {metrics.csat.average_rating}
                            </span>
                            <span className="text-xs font-bold text-muted-foreground">/ 5.0</span>
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {isRtl ? `بناءً على ${metrics.csat.total_ratings} تقييم عملاء` : `Based on ${metrics.csat.total_ratings} customer ratings`}
                        </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                {isRtl ? 'معدل الرضا الإيجابي' : 'Satisfaction Rate'}
                            </span>
                            <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                                <ThumbsUp className="size-4" />
                            </div>
                        </div>
                        <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                            {metrics.csat.satisfaction_rate}%
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {isRtl ? 'تقييمات 4 أو 5 نجوم' : 'Rated 4 or 5 stars'}
                        </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                {isRtl ? 'تم حلها هذا الشهر' : 'Resolved This Month'}
                            </span>
                            <div className="size-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                                <CheckCircle2 className="size-4" />
                            </div>
                        </div>
                        <div className="text-3xl font-black text-blue-600 dark:text-blue-400">
                            {metrics.resolution.resolved_this_month}
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {isRtl ? `${metrics.resolution.resolved_this_week} تم حلها هذا الأسبوع` : `${metrics.resolution.resolved_this_week} resolved this week`}
                        </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-2xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                                {isRtl ? 'جاهزية الفريق' : 'Team Availability'}
                            </span>
                            <div className="size-8 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
                                <UserCheck className="size-4" />
                            </div>
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-black text-purple-600 dark:text-purple-400">
                                {metrics.team.online_count}
                            </span>
                            <span className="text-xs font-bold text-muted-foreground">
                                / {metrics.team.total_count} {isRtl ? 'متصل' : 'Online'}
                            </span>
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {isRtl ? 'ممثلو خدمة جاهزون للاستجابة' : 'Active CS agents ready'}
                        </span>
                    </div>
                </div>

                {/* 2. CSAT Distribution & Personal Performance */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* CSAT Star Distribution */}
                    <div className="p-6 rounded-3xl bg-card border border-border/80 shadow-2xs space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <Star className="size-4 text-amber-500 fill-amber-500" />
                                <span>{isRtl ? 'توزيع تقييمات رضا العملاء' : 'Customer Satisfaction Breakdown'}</span>
                            </h2>
                            <span className="text-xs font-bold text-muted-foreground">
                                {metrics.csat.total_ratings} {isRtl ? 'إجمالي التقييمات' : 'Total Ratings'}
                            </span>
                        </div>

                        <div className="space-y-2.5">
                            {[5, 4, 3, 2, 1].map((star) => {
                                const count = metrics.csat.rating_breakdown[star] || 0;
                                const pct = metrics.csat.total_ratings > 0 ? (count / metrics.csat.total_ratings) * 100 : 0;
                                return (
                                    <div key={star} className="flex items-center gap-3 text-xs">
                                        <div className="flex items-center gap-1 w-12 font-bold text-foreground">
                                            <span>{star}</span>
                                            <Star className="size-3 text-amber-500 fill-amber-500" />
                                        </div>

                                        <div className="flex-1 h-3 rounded-full bg-muted/60 overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all duration-500 ${
                                                    star >= 4
                                                        ? 'bg-emerald-500'
                                                        : star === 3
                                                        ? 'bg-amber-500'
                                                        : 'bg-rose-500'
                                                }`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>

                                        <div className="w-16 text-end text-muted-foreground font-mono font-medium">
                                            {count} ({pct.toFixed(0)}%)
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* My Personal Performance */}
                    <div className="p-6 rounded-3xl bg-card border border-border/80 shadow-2xs space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                                <TrendingUp className="size-4 text-primary" />
                                <span>{isRtl ? 'مؤشرات أدائك الفردية' : 'Your Agent Performance'}</span>
                            </h2>
                            <span className="text-xs font-bold text-primary">{isRtl ? 'الأداء الشخصي' : 'Personal Metrics'}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/60">
                                <span className="text-[11px] text-muted-foreground block">{isRtl ? 'طابورك النشط' : 'Your Active Queue'}</span>
                                <span className="text-2xl font-black text-primary mt-1 block">
                                    {metrics.my_performance.active}
                                </span>
                                <span className="text-[10px] text-muted-foreground">{isRtl ? 'قيد المتابعة ومفتوحة' : 'In progress & open'}</span>
                            </div>

                            <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/60">
                                <span className="text-[11px] text-muted-foreground block">{isRtl ? 'تم حلها بواسطتك' : 'Total Resolved By You'}</span>
                                <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 block">
                                    {metrics.my_performance.resolved}
                                </span>
                                <span className="text-[10px] text-muted-foreground">{isRtl ? 'حالات منجزة' : 'Completed cases'}</span>
                            </div>

                            <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/60">
                                <span className="text-[11px] text-muted-foreground block">{isRtl ? 'متوسط تقييمك' : 'Your Average Rating'}</span>
                                <div className="flex items-baseline gap-1 mt-1">
                                    <span className="text-2xl font-black text-foreground">
                                        {metrics.my_performance.average_rating}
                                    </span>
                                    <span className="text-xs text-muted-foreground">★</span>
                                </div>
                                <span className="text-[10px] text-muted-foreground">{isRtl ? 'عبر التذاكر المخصصة لك' : 'Across your assigned cases'}</span>
                            </div>

                            <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/60">
                                <span className="text-[11px] text-muted-foreground block">{isRtl ? 'معدل الحل العام' : 'Platform Resolution Rate'}</span>
                                <span className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1 block">
                                    {metrics.resolution.resolution_rate}%
                                </span>
                                <span className="text-[10px] text-muted-foreground">{isRtl ? 'إنجاز الفريق الإجمالي' : 'Team-wide completion'}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3. Category & Priority Distributions */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Inquiry Categories */}
                    <div className="p-6 rounded-3xl bg-card border border-border/80 shadow-2xs space-y-4">
                        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                            <Layers className="size-4 text-primary" />
                            <span>{isRtl ? 'الاستفسارات حسب التصنيف' : 'Inquiries by Category'}</span>
                        </h2>

                        <div className="space-y-2">
                            {metrics.categories.map((cat, idx) => (
                                <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-muted/30 border border-border/50 text-xs">
                                    <span className="font-semibold text-foreground capitalize">
                                        {getCategoryLabel(cat.name)}
                                    </span>
                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-background text-foreground border border-border">
                                        {cat.count} {isRtl ? 'تذكرة' : (cat.count === 1 ? 'ticket' : 'tickets')}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Recent Customer Feedback Reviews */}
                    <div className="p-6 rounded-3xl bg-card border border-border/80 shadow-2xs space-y-4">
                        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                            <Smile className="size-4 text-emerald-500" />
                            <span>{isRtl ? 'أحدث تقييمات وملاحظات العملاء' : 'Recent Customer Reviews & CSAT Feedback'}</span>
                        </h2>

                        <div className="space-y-3 max-h-96 overflow-y-auto pe-1">
                            {metrics.recent_feedback.length === 0 ? (
                                <div className="text-center py-10 text-xs text-muted-foreground">
                                    {isRtl ? 'لا توجد تقييمات مسجلة للعملاء حتى الآن.' : 'No customer ratings recorded yet.'}
                                </div>
                            ) : (
                                metrics.recent_feedback.map((item) => (
                                    <div key={item.id} className="p-3.5 rounded-2xl bg-muted/30 border border-border/60 text-xs space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-1 text-amber-500">
                                                {Array.from({ length: 5 }).map((_, i) => (
                                                    <Star
                                                        key={i}
                                                        className={`size-3.5 ${
                                                            i < item.rating
                                                                ? 'fill-amber-500 text-amber-500'
                                                                : 'text-muted-foreground/30'
                                                        }`}
                                                    />
                                                ))}
                                                <span className="font-bold text-foreground ms-1">{item.rating}/5</span>
                                            </div>

                                            <span className="text-[10px] text-muted-foreground font-medium" dir={isRtl ? 'rtl' : 'ltr'}>
                                                {item.rated_at}
                                            </span>
                                        </div>

                                        {item.feedback ? (
                                            <p className="text-xs text-foreground font-medium italic">
                                                "{item.feedback}"
                                            </p>
                                        ) : (
                                            <p className="text-[11px] text-muted-foreground italic">
                                                {isRtl ? 'تم إرسال التقييم بدون تعليق.' : 'Rating submitted without comment.'}
                                            </p>
                                        )}

                                        <div className="text-[10px] text-muted-foreground flex items-center justify-between pt-1 border-t border-border/40">
                                            <span>{isRtl ? 'العميل: ' : 'Customer: '}<strong className="text-foreground">{item.customer_name}</strong></span>
                                            <span>{isRtl ? 'تمت المعالجة بواسطة: ' : 'Handled by: '}<strong className="text-foreground">{item.agent_name}</strong></span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </PanelLayout>
    );
}
