import type { Config } from "tailwindcss";
export default {
    darkMode: ["class"],
    content: [
        "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                background: "oklch(var(--background) / <alpha-value>)",
                foreground: "oklch(var(--foreground) / <alpha-value>)",
                meta: "oklch(var(--meta-foreground) / <alpha-value>)",
                card: {
                    DEFAULT: "oklch(var(--card) / <alpha-value>)",
                    foreground: "oklch(var(--card-foreground) / <alpha-value>)",
                },
                popover: {
                    DEFAULT: "oklch(var(--popover) / <alpha-value>)",
                    foreground: "oklch(var(--popover-foreground) / <alpha-value>)",
                },
                primary: {
                    DEFAULT: "oklch(var(--primary) / <alpha-value>)",
                    foreground: "oklch(var(--primary-foreground) / <alpha-value>)",
                },
                secondary: {
                    DEFAULT: "oklch(var(--secondary) / <alpha-value>)",
                    foreground: "oklch(var(--secondary-foreground) / <alpha-value>)",
                },
                muted: {
                    DEFAULT: "oklch(var(--muted) / <alpha-value>)",
                    foreground: "oklch(var(--muted-foreground) / <alpha-value>)",
                },
                accent: {
                    DEFAULT: "oklch(var(--accent) / <alpha-value>)",
                    foreground: "oklch(var(--accent-foreground) / <alpha-value>)",
                },
                destructive: {
                    DEFAULT: "oklch(var(--destructive) / <alpha-value>)",
                    foreground: "oklch(var(--destructive-foreground) / <alpha-value>)",
                },
                success: {
                    DEFAULT: "oklch(var(--success) / <alpha-value>)",
                    foreground: "oklch(var(--success-foreground) / <alpha-value>)",
                },
                warning: {
                    DEFAULT: "oklch(var(--warning) / <alpha-value>)",
                    foreground: "oklch(var(--warning-foreground) / <alpha-value>)",
                },
                border: "oklch(var(--border) / <alpha-value>)",
                input: "oklch(var(--input) / <alpha-value>)",
                ring: "oklch(var(--ring) / <alpha-value>)",
                status: {
                    scheduled: "oklch(var(--status-scheduled-raw) / <alpha-value>)",
                    confirmed: "oklch(var(--status-confirmed-raw) / <alpha-value>)",
                    arrived: "oklch(var(--status-arrived-raw) / <alpha-value>)",
                    waiting: "oklch(var(--status-waiting-raw) / <alpha-value>)",
                    "in-progress": "oklch(var(--status-in-progress-raw) / <alpha-value>)",
                    completed: "oklch(var(--status-completed-raw) / <alpha-value>)",
                    "no-show": "oklch(var(--status-no-show-raw) / <alpha-value>)",
                },
                product: {
                    private: "oklch(var(--product-private-raw) / <alpha-value>)",
                    insurance: "oklch(var(--product-insurance-raw) / <alpha-value>)",
                    plan: "oklch(var(--product-plan-raw) / <alpha-value>)",
                    return: "oklch(var(--product-return-raw) / <alpha-value>)",
                    procedure: "oklch(var(--product-procedure-raw) / <alpha-value>)",
                    other: "oklch(var(--product-other-raw) / <alpha-value>)",
                },
                period: {
                    morning: "oklch(var(--period-morning-raw) / <alpha-value>)",
                    afternoon: "oklch(var(--period-afternoon-raw) / <alpha-value>)",
                    night: "oklch(var(--period-night-raw) / <alpha-value>)",
                },
                chart: {
                    "1": "oklch(var(--chart-1) / <alpha-value>)",
                    "2": "oklch(var(--chart-2) / <alpha-value>)",
                    "3": "oklch(var(--chart-3) / <alpha-value>)",
                    "4": "oklch(var(--chart-4) / <alpha-value>)",
                    "5": "oklch(var(--chart-5) / <alpha-value>)",
                },
                sidebar: {
                    DEFAULT: "oklch(var(--sidebar-background) / <alpha-value>)",
                    foreground: "oklch(var(--sidebar-foreground) / <alpha-value>)",
                    primary: "oklch(var(--sidebar-primary) / <alpha-value>)",
                    "primary-foreground": "oklch(var(--sidebar-primary-foreground) / <alpha-value>)",
                    accent: "oklch(var(--sidebar-accent) / <alpha-value>)",
                    "accent-foreground": "oklch(var(--sidebar-accent-foreground) / <alpha-value>)",
                    border: "oklch(var(--sidebar-border) / <alpha-value>)",
                    ring: "oklch(var(--sidebar-ring) / <alpha-value>)",
                },
            },
            borderRadius: {
                lg: "var(--radius)",
                md: "calc(var(--radius) - 2px)",
                sm: "calc(var(--radius) - 4px)",
            },
            fontFamily: {
                sans: ["var(--font-geist-sans)"],
                mono: ["var(--font-geist-mono)"],
            },
            keyframes: {
                "fade-in": {
                    "0%": { opacity: "0", transform: "translateY(10px)" },
                    "100%": { opacity: "1", transform: "translateY(0)" },
                },
                "slide-in": {
                    "0%": { transform: "translateX(-100%)" },
                    "100%": { transform: "translateX(0)" },
                },
                sparkle: {
                    "0%, 100%": { opacity: "0.35", transform: "scale(0.98)" },
                    "50%": { opacity: "0.95", transform: "scale(1)" },
                },
                "pulse-slow": {
                    "0%, 100%": { opacity: "0.3" },
                    "50%": { opacity: "0.6" },
                },
                shimmer: {
                    "0%": { transform: "translateX(-100%)" },
                    "100%": { transform: "translateX(100%)" },
                },
                "gradient-shift": {
                    "0%, 100%": { backgroundPosition: "0% 50%" },
                    "50%": { backgroundPosition: "100% 50%" },
                },
                aurora: {
                    from: {
                        backgroundPosition: "50% 50%, 50% 50%",
                    },
                    to: {
                        backgroundPosition: "350% 50%, 350% 50%",
                    },
                },
            },
            animation: {
                "fade-in": "fade-in 0.3s ease-out",
                "slide-in": "slide-in 0.3s ease-out",
                sparkle: "sparkle 2.2s ease-in-out infinite",
                "pulse-slow": "pulse-slow 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
                shimmer: "shimmer 2s linear infinite",
                "gradient-shift": "gradient-shift 3s ease infinite",
                aurora: "aurora 60s linear infinite",
            },
        },
    },
    plugins: [require("tailwindcss-animate"), require("@tailwindcss/typography")],
} satisfies Config;
