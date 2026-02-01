'use client';

import { useEffect } from 'react';
import { useThemeStore } from '@/store/theme-store';

/**
 * Theme provider component that initializes theme on page load
 * Must be used as a client component wrapper
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const { initTheme } = useThemeStore();

    useEffect(() => {
        initTheme();
    }, [initTheme]);

    return <>{children}</>;
}
