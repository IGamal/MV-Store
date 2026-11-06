import { Head, Link, usePage } from '@inertiajs/react';
import StoreLogo from '@/components/store-logo';
import { GoogleIcon, FacebookIcon, XIcon } from '@/components/social-auth-buttons';
import { Button } from '@/components/ui/button';
import { dashboard, login, register } from '@/routes';
import { ArrowRight, ShoppingBag, ShieldCheck, Zap, Sparkles } from 'lucide-react';

export default function Welcome() {
    const { auth } = usePage<{ auth: { user?: { name: string; email: string } } }>().props;

    return (
        <>
            <Head title="MV-Store - Modern E-Commerce Platform" />

            <div className="min-h-screen bg-linear-to-b from-background via-muted/30 to-background text-foreground flex flex-col selection:bg-primary selection:text-primary-foreground">
                {/* Navbar */}
                <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
                    <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                        <Link href="/" className="transition-opacity hover:opacity-90">
                            <StoreLogo />
                        </Link>

                        <nav className="flex items-center gap-3">
                            {auth?.user ? (
                                <Button asChild className="gap-2 font-semibold">
                                    <Link href={dashboard()}>
                                        <span>Dashboard ({auth.user.name})</span>
                                        <ArrowRight className="size-4" />
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button variant="ghost" asChild className="font-medium">
                                        <Link href={login()}>Sign In</Link>
                                    </Button>
                                    <Button asChild className="gap-1.5 font-semibold shadow-xs">
                                        <Link href={register()}>
                                            <span>Create Account</span>
                                            <ArrowRight className="size-3.5" />
                                        </Link>
                                    </Button>
                                </>
                            )}
                        </nav>
                    </div>
                </header>

                {/* Hero Section */}
                <main className="flex-1">
                    <section className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="text-center max-w-3xl mx-auto">
                                <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary mb-6 shadow-xs">
                                    <Sparkles className="size-3.5 text-primary" />
                                    <span>Welcome to MV-Store Platform</span>
                                </div>

                                <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl text-foreground">
                                    The modern marketplace for next-gen retail.
                                </h1>

                                <p className="mt-5 text-lg text-muted-foreground sm:text-xl leading-relaxed">
                                    Experience seamless shopping with unified authentication. Sign in and register effortlessly on a single page with your email or your favorite social accounts.
                                </p>

                                {/* Action Buttons */}
                                <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                                    <Button size="lg" asChild className="w-full sm:w-auto h-12 px-7 text-base font-semibold shadow-md">
                                        <Link href={login()}>
                                            <span>Sign In / Sign Up Now</span>
                                            <ArrowRight className="size-4 ml-1.5" />
                                        </Link>
                                    </Button>
                                    <Button size="lg" variant="outline" asChild className="w-full sm:w-auto h-12 px-7 text-base font-medium">
                                        <Link href={register()}>
                                            <span>Create Free Account</span>
                                        </Link>
                                    </Button>
                                </div>

                                {/* Supported Social Providers Badges */}
                                <div className="mt-10 pt-8 border-t border-border/60">
                                    <p className="text-xs uppercase tracking-wider font-semibold text-muted-foreground mb-4">
                                        Fast 1-Click Social Sign In & Sign Up
                                    </p>
                                    <div className="flex flex-wrap items-center justify-center gap-3">
                                        <Link
                                            href={login()}
                                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border/80 bg-card hover:bg-muted/70 transition-all text-xs font-medium shadow-xs"
                                        >
                                            <GoogleIcon className="size-4" />
                                            <span>Google</span>
                                        </Link>
                                        <Link
                                            href={login()}
                                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border/80 bg-card hover:bg-muted/70 transition-all text-xs font-medium shadow-xs"
                                        >
                                            <FacebookIcon className="size-4" />
                                            <span>Facebook</span>
                                        </Link>
                                        <Link
                                            href={login()}
                                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border/80 bg-card hover:bg-muted/70 transition-all text-xs font-medium shadow-xs"
                                        >
                                            <XIcon className="size-4" />
                                            <span>X (Twitter)</span>
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Features Grid */}
                    <section className="py-16 bg-muted/40 border-t border-border/60">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs transition-transform hover:-translate-y-1">
                                    <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                                        <ShoppingBag className="size-6" />
                                    </div>
                                    <h3 className="text-lg font-bold">Unified Auth Interface</h3>
                                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                                        No more bouncing between separate login and signup pages. Switch seamlessly between signing in and creating an account in place.
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs transition-transform hover:-translate-y-1">
                                    <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                                        <Zap className="size-6" />
                                    </div>
                                    <h3 className="text-lg font-bold">Multi-Provider OAuth</h3>
                                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                                        Connect with Google, Facebook, or X. Existing accounts with matching email addresses are intelligently linked.
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs transition-transform hover:-translate-y-1">
                                    <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                                        <ShieldCheck className="size-6" />
                                    </div>
                                    <h3 className="text-lg font-bold">Secure Architecture</h3>
                                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                                        Engineered with Laravel 12 Fortify, Inertia.js React, passkey verification, and robust encrypted sessions.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>
                </main>

                {/* Footer */}
                <footer className="border-t border-border/60 py-8 bg-background">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
                        <div className="flex items-center gap-2">
                            <StoreLogo />
                        </div>
                        <p>© 2026 MV-Store. All rights reserved.</p>
                    </div>
                </footer>
            </div>
        </>
    );
}
