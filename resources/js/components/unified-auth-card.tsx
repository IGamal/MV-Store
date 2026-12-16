import { useState, useEffect } from 'react';
import { Form, Head, usePage } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import PasskeyVerify from '@/components/passkey-verify';
import SocialAuthButtons from '@/components/social-auth-buttons';
import StoreLogo from '@/components/store-logo';
import LanguageThemeControls from '@/components/language-theme-controls';
import { useLocale } from '@/hooks/use-locale';
import { store as loginStore } from '@/routes/login';
import { store as registerStore } from '@/routes/register';
import { request as forgotPasswordRoute } from '@/routes/password';
import { redirect as socialRedirect } from '@/routes/social';
import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';

export interface UnifiedAuthProps {
    status?: string;
    canResetPassword?: boolean;
    passwordRules?: string;
    defaultTab?: 'signin' | 'signup';
}

export default function UnifiedAuthCard({
    status,
    canResetPassword = true,
    passwordRules = '',
    defaultTab = 'signin',
}: UnifiedAuthProps) {
    const [activeTab, setActiveTab] = useState<'signin' | 'signup'>(defaultTab);
    const { t, isRtl } = useLocale();
    const { errors } = usePage<{
        errors: Record<string, string>;
        flash?: { status?: string };
        unconfigured_provider?: string;
    }>().props;

    // Synchronize tab if defaultTab changes (e.g. navigation between /login and /register)
    useEffect(() => {
        setActiveTab(defaultTab);
    }, [defaultTab]);

    const handleTabChange = (tab: 'signin' | 'signup') => {
        setActiveTab(tab);
        const newPath = tab === 'signup' ? '/register' : '/login';
        if (window.location.pathname !== newPath) {
            window.history.replaceState(null, '', newPath);
        }
    };

    const socialError = errors?.social;
    const isLocalOrDebug = true;

    return (
        <div className="w-full">
            <Head title={activeTab === 'signin' ? `${t('auth.signin_tab')} - MV-Store` : `${t('auth.signup_tab')} - MV-Store`} />

            {/* Top Bar Switcher right above the form */}
            <div className="mb-4 flex items-center justify-between">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {t('nav.multivendor_badge')}
                </div>
                <LanguageThemeControls compact />
            </div>

            {/* MV-Store Brand Header */}
            <div className="mb-6 flex flex-col items-center text-center">
                <StoreLogo className="mb-2" />
                <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                    {activeTab === 'signin' ? t('auth.welcome_back') : t('auth.join_title')}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground max-w-sm">
                    {activeTab === 'signin' ? t('auth.welcome_sub') : t('auth.join_sub')}
                </p>
            </div>

            {/* Status & Error Alerts */}
            {status && (
                <Alert className="mb-5 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                    <AlertTitle>{isRtl ? 'تم بنجاح' : 'Success'}</AlertTitle>
                    <AlertDescription>{status}</AlertDescription>
                </Alert>
            )}

            {socialError && (
                <Alert variant="destructive" className="mb-5">
                    <AlertCircle className="size-4" />
                    <AlertTitle>{isRtl ? 'تنبيه تسجيل الدخول الاجتماعي' : 'Social Authentication Notice'}</AlertTitle>
                    <AlertDescription className="mt-1 flex flex-col gap-2">
                        <span>{socialError}</span>
                        {isLocalOrDebug && (socialError.includes('.env') || socialError.includes('credentials')) && (
                            <div className="mt-2 flex flex-wrap gap-2 pt-1 border-t border-destructive/20">
                                <span className="text-xs text-muted-foreground self-center">
                                    {isRtl ? 'اختبار سريع للمطور:' : 'Quick development test:'}
                                </span>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    asChild
                                    className="h-7 text-xs bg-card"
                                >
                                    <a href={`${socialRedirect.url('google')}?dev_mock=1`}>
                                        <Sparkles className="size-3 mr-1 text-amber-500" />
                                        {isRtl ? 'تجربة مستخدم Google التجريبي' : 'Test Google Demo User'}
                                    </a>
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    asChild
                                    className="h-7 text-xs bg-card"
                                >
                                    <a href={`${socialRedirect.url('facebook')}?dev_mock=1`}>
                                        <Sparkles className="size-3 mr-1 text-blue-500" />
                                        {isRtl ? 'تجربة مستخدم Facebook التجريبي' : 'Test Facebook Demo User'}
                                    </a>
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    asChild
                                    className="h-7 text-xs bg-card"
                                >
                                    <a href={`${socialRedirect.url('x')}?dev_mock=1`}>
                                        <Sparkles className="size-3 mr-1 text-foreground" />
                                        {isRtl ? 'تجربة مستخدم X التجريبي' : 'Test X Demo User'}
                                    </a>
                                </Button>
                            </div>
                        )}
                    </AlertDescription>
                </Alert>
            )}

            <div className="rounded-2xl border border-border/70 bg-card p-6 sm:p-8 shadow-sm">
                {/* Segmented Tab Switcher */}
                <div className="mb-6 grid grid-cols-2 rounded-xl bg-muted/70 p-1.5 text-sm font-medium">
                    <button
                        type="button"
                        onClick={() => handleTabChange('signin')}
                        className={`cursor-pointer rounded-lg py-2.5 text-center text-sm transition-all ${
                            activeTab === 'signin'
                                ? 'bg-background text-foreground font-semibold shadow-xs'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                        data-test="tab-signin"
                    >
                        {t('auth.signin_tab')}
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTabChange('signup')}
                        className={`cursor-pointer rounded-lg py-2.5 text-center text-sm transition-all ${
                            activeTab === 'signup'
                                ? 'bg-background text-foreground font-semibold shadow-xs'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                        data-test="tab-signup"
                    >
                        {t('auth.signup_tab')}
                    </button>
                </div>

                {/* Social Login / Signup Buttons (Google, Facebook, X) */}
                <div className="space-y-3">
                    <p className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {activeTab === 'signin' ? t('auth.social_signin') : t('auth.social_signup')}
                    </p>
                    <SocialAuthButtons
                        actionText={activeTab === 'signin' ? 'Sign in' : 'Sign up'}
                        layout="stacked"
                    />
                    {activeTab === 'signin' && (
                        <div className="pt-1">
                            <PasskeyVerify separator="" />
                        </div>
                    )}
                </div>

                {/* Divider */}
                <div className="relative my-6 text-center text-xs">
                    <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t border-border" />
                    </div>
                    <span className="relative bg-card px-3 uppercase text-muted-foreground font-medium tracking-wider">
                        {t('auth.or_email')}
                    </span>
                </div>

                {/* Tab 1: SIGN IN FORM */}
                {activeTab === 'signin' && (
                    <>
                        <Form
                            {...loginStore.form()}
                            resetOnSuccess={['password']}
                            className="flex flex-col gap-5"
                        >
                            {({ processing, errors: formErrors }) => (
                                <>
                                    <div className="grid gap-2">
                                        <Label htmlFor="signin-email">{t('auth.email')}</Label>
                                        <Input
                                            id="signin-email"
                                            type="email"
                                            name="email"
                                            required
                                            autoFocus
                                            tabIndex={1}
                                            autoComplete="email"
                                            placeholder="you@example.com"
                                            dir="ltr"
                                        />
                                        <InputError message={formErrors.email} />
                                    </div>

                                    <div className="grid gap-2">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="signin-password">{t('auth.password')}</Label>
                                            {canResetPassword && (
                                                <TextLink
                                                    href={forgotPasswordRoute()}
                                                    className="text-xs text-primary hover:underline"
                                                    tabIndex={5}
                                                >
                                                    {t('auth.forgot_password')}
                                                </TextLink>
                                            )}
                                        </div>
                                        <PasswordInput
                                            id="signin-password"
                                            name="password"
                                            required
                                            tabIndex={2}
                                            autoComplete="current-password"
                                            placeholder="••••••••"
                                            dir="ltr"
                                        />
                                        <InputError message={formErrors.password} />
                                    </div>

                                    <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
                                        <Checkbox
                                            id="remember"
                                            name="remember"
                                            tabIndex={3}
                                        />
                                        <Label htmlFor="remember" className="text-sm font-normal text-muted-foreground cursor-pointer">
                                            {t('auth.remember_me')}
                                        </Label>
                                    </div>

                                    <Button
                                        type="submit"
                                        className="mt-2 w-full h-11 text-sm font-semibold shadow-xs"
                                        tabIndex={4}
                                        disabled={processing}
                                        data-test="signin-submit-button"
                                    >
                                        {processing && <Spinner className="mr-2" />}
                                        {t('auth.signin_btn')}
                                    </Button>

                                    <div className="mt-2 text-center text-sm text-muted-foreground">
                                        {t('auth.no_account')}{' '}
                                        <button
                                            type="button"
                                            onClick={() => handleTabChange('signup')}
                                            className="cursor-pointer font-semibold text-primary underline underline-offset-4 hover:opacity-90"
                                            tabIndex={6}
                                        >
                                            {t('auth.signup_here')}
                                        </button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </>
                )}

                {/* Tab 2: SIGN UP FORM */}
                {activeTab === 'signup' && (
                    <Form
                        {...registerStore.form()}
                        resetOnSuccess={['password', 'password_confirmation']}
                        disableWhileProcessing
                        className="flex flex-col gap-4"
                    >
                        {({ processing, errors: formErrors }) => (
                            <>
                                <div className="grid gap-2">
                                    <Label htmlFor="signup-name">{t('auth.name')}</Label>
                                    <Input
                                        id="signup-name"
                                        type="text"
                                        required
                                        autoFocus
                                        tabIndex={1}
                                        autoComplete="name"
                                        name="name"
                                        placeholder={isRtl ? 'الاسم الكامل' : 'Alex Mercer'}
                                    />
                                    <InputError message={formErrors.name} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="signup-email">{t('auth.email')}</Label>
                                    <Input
                                        id="signup-email"
                                        type="email"
                                        required
                                        tabIndex={2}
                                        autoComplete="email"
                                        name="email"
                                        placeholder="you@example.com"
                                        dir="ltr"
                                    />
                                    <InputError message={formErrors.email} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="signup-password">{t('auth.password')}</Label>
                                    <PasswordInput
                                        id="signup-password"
                                        required
                                        tabIndex={3}
                                        autoComplete="new-password"
                                        name="password"
                                        placeholder="••••••••"
                                        passwordrules={passwordRules}
                                        dir="ltr"
                                    />
                                    <InputError message={formErrors.password} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="signup-password-confirmation">{t('auth.confirm_password')}</Label>
                                    <PasswordInput
                                        id="signup-password-confirmation"
                                        required
                                        tabIndex={4}
                                        autoComplete="new-password"
                                        name="password_confirmation"
                                        placeholder="••••••••"
                                        passwordrules={passwordRules}
                                        dir="ltr"
                                    />
                                    <InputError message={formErrors.password_confirmation} />
                                </div>

                                <Button
                                    type="submit"
                                    className="mt-2 w-full h-11 text-sm font-semibold shadow-xs"
                                    tabIndex={5}
                                    disabled={processing}
                                    data-test="signup-submit-button"
                                >
                                    {processing && <Spinner className="mr-2" />}
                                    {t('auth.signup_btn')}
                                </Button>

                                <div className="mt-2 text-center text-sm text-muted-foreground">
                                    {t('auth.have_account')}{' '}
                                    <button
                                        type="button"
                                        onClick={() => handleTabChange('signin')}
                                        className="cursor-pointer font-semibold text-primary underline underline-offset-4 hover:opacity-90"
                                        tabIndex={6}
                                    >
                                        {t('auth.signin_here')}
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                )}
            </div>

            {/* Footer Trust Info */}
            <div className="mt-6 text-center text-xs text-muted-foreground">
                {t('auth.trust_footer')}
            </div>
        </div>
    );
}
