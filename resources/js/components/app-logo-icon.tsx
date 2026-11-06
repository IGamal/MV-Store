import type { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            {...props}
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Bag Body */}
            <rect
                x="8"
                y="14"
                width="32"
                height="28"
                rx="6"
                className="fill-current text-primary"
            />
            {/* Handle */}
            <path
                d="M17 17V12C17 8.134 20.134 5 24 5C27.866 5 31 8.134 31 12V17"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                className="stroke-primary"
            />
            {/* MV Lettermark in Bag */}
            <path
                d="M16 24L20 34L24 26L28 34L32 24"
                stroke="white"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}
