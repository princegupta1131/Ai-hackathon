import type { Metadata } from 'next';
import '@/styles/globals.css';
import { ThemeProvider } from '@/components/providers/ThemeProvider';

export const metadata: Metadata = {
    title: 'Project SPAN - AI Code Generator',
    description: 'Transform natural language into production-ready code with AI-powered schema generation',
    keywords: ['AI', 'code generator', 'schema', 'Next.js', 'React', 'Angular', 'Vue'],
    authors: [{ name: 'Project SPAN Team' }],
    openGraph: {
        title: 'Project SPAN - AI Code Generator',
        description: 'Transform natural language into production-ready code',
        type: 'website',
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <script
                    dangerouslySetInnerHTML={{
                        __html: `
                            (function() {
                                try {
                                    var stored = localStorage.getItem('span-theme');
                                    var theme = stored ? JSON.parse(stored).state.theme : 'dark';
                                    if (theme === 'system') {
                                        theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                                    }
                                    document.documentElement.classList.add(theme);
                                } catch (e) {
                                    document.documentElement.classList.add('dark');
                                }
                            })();
                        `,
                    }}
                />
            </head>
            <body className="min-h-screen antialiased">
                <ThemeProvider>
                    <div className="flex min-h-screen">
                        {children}
                    </div>
                </ThemeProvider>
            </body>
        </html>
    );
}
