// Components
import { Form, Head, setLayoutProps } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLocale } from '@/hooks/use-locale';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }: { status?: string }) {
    const { isRtl } = useLocale();

    setLayoutProps({
        title: isRtl ? 'نسيت كلمة المرور' : 'Forgot password',
        description: isRtl
            ? 'أدخل بريدك الإلكتروني لاستلام رابط إعادة تعيين كلمة المرور'
            : 'Enter your email to receive a password reset link',
    });

    return (
        <>
            <Head title={isRtl ? 'نسيت كلمة المرور' : 'Forgot password'} />

            {status && (
                <div className="mb-4 text-center text-sm font-medium text-green-600">
                    {status}
                </div>
            )}

            <div className="space-y-6">
                <Form {...email.form()}>
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="email">{isRtl ? 'البريد الإلكتروني' : 'Email address'}</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    autoComplete="off"
                                    autoFocus
                                    placeholder="email@example.com"
                                    dir="ltr"
                                />

                                <InputError message={errors.email} />
                            </div>

                            <div className="my-6 flex items-center justify-start">
                                <Button
                                    className="w-full"
                                    disabled={processing}
                                    data-test="email-password-reset-link-button"
                                >
                                    {processing && (
                                        <LoaderCircle className="h-4 w-4 animate-spin" />
                                    )}
                                    {isRtl ? 'إرسال رابط إعادة التعيين' : 'Email password reset link'}
                                </Button>
                            </div>
                        </>
                    )}
                </Form>

                <div className="space-x-1 rtl:space-x-reverse text-center text-sm text-muted-foreground">
                    <span>{isRtl ? 'أو العودة إلى' : 'Or, return to'}</span>
                    <TextLink href={login()}>{isRtl ? 'تسجيل الدخول' : 'log in'}</TextLink>
                </div>
            </div>
        </>
    );
}
