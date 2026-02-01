'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Available theme modes */
export type Theme = 'light' | 'dark' | 'system';

/** Theme store state and actions */
interface ThemeStore {
    /** Current theme setting */
    theme: Theme;
    /** Resolved theme (light or dark) after system preference */
    resolvedTheme: 'light' | 'dark';
    /** Updates the theme preference */
    setTheme: (theme: Theme) => void;
    /** Initializes theme from system preference */
    initTheme: () => void;
}

/**
 * Global theme store with persistence
 * Manages light/dark theme switching with system preference support
 */
export const useThemeStore = create<ThemeStore>()(
    persist(
        (set, get) => ({
            theme: 'dark',
            resolvedTheme: 'dark',

            setTheme: (theme: Theme) => {
                const resolved = resolveTheme(theme);
                set({ theme, resolvedTheme: resolved });
                applyTheme(resolved);
            },

            initTheme: () => {
                const { theme } = get();
                const resolved = resolveTheme(theme);
                set({ resolvedTheme: resolved });
                applyTheme(resolved);

                // Listen for system preference changes
                if (typeof window !== 'undefined') {
                    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
                    mediaQuery.addEventListener('change', () => {
                        const currentTheme = get().theme;
                        if (currentTheme === 'system') {
                            const newResolved = resolveTheme('system');
                            set({ resolvedTheme: newResolved });
                            applyTheme(newResolved);
                        }
                    });
                }
            },
        }),
        {
            name: 'span-theme',
            partialize: (state) => ({ theme: state.theme }),
        }
    )
);

/**
 * Resolves theme setting to actual light/dark value
 * @param theme - Theme setting (light, dark, or system)
 * @returns Resolved theme value
 */
function resolveTheme(theme: Theme): 'light' | 'dark' {
    if (theme === 'system') {
        if (typeof window !== 'undefined') {
            return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }
        return 'dark';
    }
    return theme;
}

/**
 * Applies theme to document
 * @param theme - Theme to apply
 */
function applyTheme(theme: 'light' | 'dark') {
    if (typeof document !== 'undefined') {
        const root = document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(theme);
    }
}
