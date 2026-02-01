'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useThemeStore, Theme } from '@/store/theme-store';
import { cn } from '@/lib/utils';

/** Theme option configuration */
interface ThemeOption {
    value: Theme;
    icon: React.ElementType;
    label: string;
}

const themeOptions: ThemeOption[] = [
    { value: 'light', icon: Sun, label: 'Light' },
    { value: 'dark', icon: Moon, label: 'Dark' },
    { value: 'system', icon: Monitor, label: 'System' },
];

/**
 * Theme toggle button with dropdown for selecting light/dark/system theme
 */
export function ThemeToggle() {
    const { theme, resolvedTheme, setTheme, initTheme } = useThemeStore();
    const [isOpen, setIsOpen] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        initTheme();
    }, [initTheme]);

    // Avoid hydration mismatch
    if (!mounted) {
        return (
            <button className="p-2 rounded-lg bg-dark-800/50 border border-dark-700/50">
                <div className="w-5 h-5" />
            </button>
        );
    }

    const CurrentIcon = resolvedTheme === 'dark' ? Moon : Sun;

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={cn(
                    "p-2 rounded-lg transition-all",
                    "bg-dark-800/50 dark:bg-dark-800/50 light:bg-white/50",
                    "border border-dark-700/50 dark:border-dark-700/50 light:border-gray-200",
                    "hover:bg-dark-700/50 dark:hover:bg-dark-700/50 light:hover:bg-gray-100",
                    "text-dark-200 dark:text-dark-200 light:text-gray-700"
                )}
                title={`Theme: ${theme}`}
            >
                <CurrentIcon className="w-5 h-5" />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <>
                        {/* Backdrop */}
                        <div
                            className="fixed inset-0 z-[100]"
                            onClick={() => setIsOpen(false)}
                        />

                        {/* Dropdown - opens upward */}
                        <motion.div
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            transition={{ duration: 0.15 }}
                            className={cn(
                                "absolute right-0 bottom-full mb-2 z-[101]",
                                "w-36 rounded-xl overflow-hidden",
                                "bg-dark-800",
                                "border border-dark-700/50",
                                "shadow-xl"
                            )}
                        >
                            {themeOptions.map((option) => (
                                <button
                                    key={option.value}
                                    onClick={() => {
                                        setTheme(option.value);
                                        setIsOpen(false);
                                    }}
                                    className={cn(
                                        "w-full flex items-center gap-3 px-4 py-2.5 transition-colors",
                                        theme === option.value
                                            ? "bg-primary-500/10 text-primary-400"
                                            : "text-dark-300 dark:text-dark-300 light:text-gray-600 hover:bg-dark-700/50 dark:hover:bg-dark-700/50 light:hover:bg-gray-100"
                                    )}
                                >
                                    <option.icon className="w-4 h-4" />
                                    <span className="text-sm font-medium">{option.label}</span>
                                </button>
                            ))}
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
}

/**
 * Simple theme toggle button (just toggles between light and dark)
 */
export function ThemeToggleSimple() {
    const { resolvedTheme, setTheme, initTheme } = useThemeStore();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        initTheme();
    }, [initTheme]);

    if (!mounted) {
        return <div className="w-9 h-9" />;
    }

    const isDark = resolvedTheme === 'dark';

    return (
        <button
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            className={cn(
                "p-2 rounded-lg transition-all",
                "hover:bg-dark-700/50 dark:hover:bg-dark-700/50",
                "text-dark-400 hover:text-dark-200"
            )}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
            <AnimatePresence mode="wait">
                <motion.div
                    key={resolvedTheme}
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                >
                    {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </motion.div>
            </AnimatePresence>
        </button>
    );
}
