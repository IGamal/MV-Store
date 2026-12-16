import { Button } from '@/components/ui/button';
import { redirect } from '@/routes/social';
import { useLocale } from '@/hooks/use-locale';

interface SocialAuthButtonsProps {
    className?: string;
    actionText?: 'Sign in' | 'Sign up' | 'Continue';
    layout?: 'stacked' | 'grid';
}

export function GoogleIcon({ className = 'size-5' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
            <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
            />
            <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
            />
            <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                fill="#FBBC05"
            />
            <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                fill="#EA4335"
            />
        </svg>
    );
}

export function FacebookIcon({ className = 'size-5' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path
                fill="#1877F2"
                d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
            />
        </svg>
    );
}

export function XIcon({ className = 'size-5' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
    );
}

export default function SocialAuthButtons({
    className = '',
    actionText = 'Continue',
    layout = 'stacked',
}: SocialAuthButtonsProps) {
    const { isRtl } = useLocale();

    const getActionLabel = (providerName: string) => {
        if (!isRtl) return `${actionText} with ${providerName}`;
        if (actionText === 'Sign up') {
            return `إنشاء حساب عبر ${providerName}`;
        }
        if (actionText === 'Sign in') {
            return `تسجيل الدخول عبر ${providerName}`;
        }
        return `المتابعة عبر ${providerName}`;
    };

    const providers = [
        {
            name: 'Google',
            id: 'google',
            icon: GoogleIcon,
            href: redirect.url('google'),
        },
        {
            name: 'Facebook',
            id: 'facebook',
            icon: FacebookIcon,
            href: redirect.url('facebook'),
        },
        {
            name: 'X',
            id: 'x',
            icon: XIcon,
            href: redirect.url('x'),
        },
    ];

    if (layout === 'grid') {
        return (
            <div className={`grid grid-cols-3 gap-3 ${className}`}>
                {providers.map((p) => {
                    const Icon = p.icon;
                    return (
                        <Button
                            key={p.id}
                            variant="outline"
                            asChild
                            className="h-11 border-border/70 bg-card hover:bg-muted/70 transition-all font-medium"
                        >
                            <a href={p.href} title={getActionLabel(p.name)} className="flex items-center justify-center gap-2">
                                <Icon className="size-5 shrink-0" />
                                <span className="text-xs font-semibold sm:inline">{p.name}</span>
                            </a>
                        </Button>
                    );
                })}
            </div>
        );
    }

    return (
        <div className={`flex flex-col gap-2.5 ${className}`}>
            {providers.map((p) => {
                const Icon = p.icon;
                return (
                    <Button
                        key={p.id}
                        variant="outline"
                        asChild
                        className="h-11 w-full justify-center gap-3 border-border/70 bg-card hover:bg-muted/70 transition-all font-medium text-sm text-foreground shadow-xs"
                    >
                        <a href={p.href}>
                            <Icon className="size-5 shrink-0" />
                            <span>{getActionLabel(p.name)}</span>
                        </a>
                    </Button>
                );
            })}
        </div>
    );
}
