/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./index.html",
        "./panel.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            // The one stacking scale. Local overlays inside a view use 10-30;
            // everything that floats over the app uses these names.
            zIndex: {
                sticky: '10', // headings that stay while their list scrolls
                rail: '40', // panels sliding over a canvas
                float: '60', // comment cards pinned over a canvas
                modal: '100', // dialogs and sheets, with their backdrops
                popover: '110', // menus, popovers, tooltips: above dialogs, so they work inside one
            },
            colors: {
                background: 'hsl(var(--background))',
                foreground: 'hsl(var(--foreground))',
                card: {
                    DEFAULT: 'hsl(var(--card))',
                    foreground: 'hsl(var(--card-foreground))',
                },
                popover: {
                    DEFAULT: 'hsl(var(--popover))',
                    foreground: 'hsl(var(--popover-foreground))',
                },
                primary: {
                    DEFAULT: 'hsl(var(--primary))',
                    foreground: 'hsl(var(--primary-foreground))',
                },
                secondary: {
                    DEFAULT: 'hsl(var(--secondary))',
                    foreground: 'hsl(var(--secondary-foreground))',
                },
                muted: {
                    DEFAULT: 'hsl(var(--muted))',
                    foreground: 'hsl(var(--muted-foreground))',
                },
                accent: {
                    DEFAULT: 'hsl(var(--accent))',
                    foreground: 'hsl(var(--accent-foreground))',
                },
                destructive: {
                    DEFAULT: 'hsl(var(--destructive))',
                    text: 'hsl(var(--destructive-text))',
                    foreground: 'hsl(var(--destructive-foreground))',
                },
                success: {
                    DEFAULT: 'hsl(var(--success))',
                    foreground: 'hsl(var(--success-foreground))',
                },
                warning: {
                    DEFAULT: 'hsl(var(--warning))',
                    text: 'hsl(var(--warning-text))',
                    foreground: 'hsl(var(--warning-foreground))',
                },
                jacket: {
                    DEFAULT: 'hsl(var(--jacket))',
                    edge: 'hsl(var(--jacket-edge))',
                },
                connector: 'hsl(var(--connector))',
                casing: 'hsl(var(--wire-casing))',
                missing: 'hsl(var(--wire-missing))',
                trace: 'hsl(var(--trace))',
                kind: {
                    board: 'hsl(var(--kind-board))',
                    module: 'hsl(var(--kind-module))',
                    subsystem: 'hsl(var(--kind-subsystem))',
                    harness: 'hsl(var(--kind-harness))',
                    link: 'hsl(var(--kind-link))',
                },
                border: 'hsl(var(--border))',
                input: 'hsl(var(--input))',
                ring: 'hsl(var(--ring))',
            },
            borderRadius: {
                lg: 'var(--radius)',
                md: 'calc(var(--radius) - 2px)',
                sm: 'calc(var(--radius) - 4px)',
            },
        },
    },
    plugins: [
        // A panel goes under the drawing where there is no room beside it. A short window keeps it beside while it can.
        ({ addVariant }) => addVariant('stacked', '@media (max-width: 559px), (max-width: 767px) and (min-height: 600px)'),
    ],
    darkMode: 'class',
}
