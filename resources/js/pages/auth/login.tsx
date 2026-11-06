import UnifiedAuthCard, { type UnifiedAuthProps } from '@/components/unified-auth-card';

export default function Login(props: UnifiedAuthProps) {
    return <UnifiedAuthCard {...props} defaultTab="signin" />;
}
