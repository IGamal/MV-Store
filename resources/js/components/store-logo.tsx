import type { SVGAttributes } from 'react';

export function StoreLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            {...props}
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Shopping Bag & Store Silhouette */}
            <rect
                x="8"
                y="14"
                width="32"
                height="28"
                rx="6"
                className="fill-primary"
            />
            {/* Bag Handle */}
            <path
                d="M17 17V12C17 8.134 20.134 5 24 5C27.866 5 31 8.134 31 12V17"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                className="stroke-primary"
            />
            {/* MV monogram cutout in bag */}
            <path
                d="M16 24L20 34L24 26L28 34L32 24"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-primary-foreground"
            />
        </svg>
    );
}

export default function StoreLogo({ className = '' }: { className?: string }) {
    return (
        <div className={`flex items-center gap-2.5 ${className}`}>
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary p-1.5 shadow-xs ring-1 ring-primary/20">
                <StoreLogoIcon className="size-full" />
            </div>
            <div className="flex flex-col text-left">
                <span className="text-xl font-bold tracking-tight text-foreground font-sans">
                    MV<span className="text-primary">-Store</span>
                </span>
                <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground -mt-1">
                    Premium Store
                </span>
            </div>
        </div>
    );
}
