import { Form, Head, setLayoutProps } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/password/confirm';
import {
    index as confirmOptions,
    store as confirmStore,
} from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyConfirmationController';
import PasskeyVerify from '@/components/passkey-verify';
import { useLocale } from '@/hooks/use-locale';

export default function ConfirmPassword() {
    const { isRtl } = useLocale();

    setLayoutProps({
        title: isRtl ? 'تأكيد كلمة المرور' : 'Confirm password',
        description: isRtl
            ? 'هذه منطقة محمية. يرجى تأكيد كلمة المرور قبل المتابعة.'
            : 'This is a secure area of the application. Please confirm your password before continuing.',
    });

    return (
        <>
            <Head title={isRtl ? 'تأكيد كلمة المرور' : 'Confirm password'} />

            <PasskeyVerify
                routes={{
                    options: confirmOptions(),
                    submit: confirmStore(),
                }}
                label={isRtl ? 'التأكيد بمفتاح المرور' : 'Confirm with passkey'}
                loadingLabel={isRtl ? 'جاري التأكيد...' : 'Confirming...'}
                separator={isRtl ? 'أو التأكيد بكلمة المرور' : 'Or confirm with password'}
            />

            <Form {...store.form()} resetOnSuccess={['password']}>
                {({ processing, errors }) => (
                    <div className="space-y-6">
                        <div className="grid gap-2">
                            <Label htmlFor="password">{isRtl ? 'كلمة المرور' : 'Password'}</Label>
                            <PasswordInput
                                id="password"
                                name="password"
                                placeholder={isRtl ? 'كلمة المرور' : 'Password'}
                                autoComplete="current-password"
                                autoFocus
                            />

                            <InputError message={errors.password} />
                        </div>

                        <div className="flex items-center">
                            <Button
                                className="w-full"
                                disabled={processing}
                                data-test="confirm-password-button"
                            >
                                {processing && <Spinner />}
                                {isRtl ? 'تأكيد كلمة المرور' : 'Confirm password'}
                            </Button>
                        </div>
                    </div>
                )}
            </Form>
        </>
    );
}
