// Components
import { Form, Head, setLayoutProps } from '@inertiajs/react';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useLocale } from '@/hooks/use-locale';
import { logout } from '@/routes';
import { send } from '@/routes/verification';

export default function VerifyEmail({ status }: { status?: string }) {
    const { isRtl } = useLocale();

    setLayoutProps({
        title: isRtl ? 'تأكيد البريد الإلكتروني' : 'Email verification',
        description: isRtl
            ? 'يرجى تأكيد عنوان بريدك الإلكتروني عبر النقر على الرابط الذي أرسلناه إليك للتو.'
            : 'Please verify your email address by clicking on the link we just emailed to you.',
    });

    return (
        <>
            <Head title={isRtl ? 'تأكيد البريد الإلكتروني' : 'Email verification'} />

            {status === 'verification-link-sent' && (
                <div className="mb-4 text-center text-sm font-medium text-green-600">
                    {isRtl
                        ? 'تم إرسال رابط تحقق جديد إلى عنوان البريد الإلكتروني الذي قدمته عند التسجيل.'
                        : 'A new verification link has been sent to the email address you provided during registration.'}
                </div>
            )}

            <Form {...send.form()} className="space-y-6 text-center">
                {({ processing }) => (
                    <>
                        <Button disabled={processing} variant="secondary">
                            {processing && <Spinner />}
                            {isRtl ? 'إعادة إرسال بريد التحقق' : 'Resend verification email'}
                        </Button>

                        <TextLink
                            href={logout()}
                            className="mx-auto block text-sm"
                        >
                            {isRtl ? 'تسجيل الخروج' : 'Log out'}
                        </TextLink>
                    </>
                )}
            </Form>
        </>
    );
}
