import UnifiedAuthCard, { type UnifiedAuthProps } from '@/components/unified-auth-card';

export default function Register(props: UnifiedAuthProps) {
    return <UnifiedAuthCard {...props} defaultTab="signup" />;
}
