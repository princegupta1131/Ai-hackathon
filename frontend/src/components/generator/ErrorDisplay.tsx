import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, Check, X, Loader2, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CodeChange {
    line: number;
    original: string;
    fixed: string;
}

interface ErrorDisplayProps {
    errors: string[];
    changes?: CodeChange[];
    isFixing?: boolean;
    onFix?: () => void;
    onDismiss?: () => void;
}

export function ErrorDisplay({
    errors,
    changes,
    isFixing = false,
    onFix,
    onDismiss
}: ErrorDisplayProps) {
    if (errors.length === 0 && !changes) return null;

    const hasChanges = changes && changes.length > 0;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-4"
            >
                {/* Error List */}
                {errors.length > 0 && !hasChanges && (
                    <div className="glass-card border-red-500/20 overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-3 bg-red-500/10 border-b border-red-500/20">
                            <div className="flex items-center gap-2">
                                <AlertCircle className="w-5 h-5 text-red-400" />
                                <span className="text-sm font-medium text-red-300">
                                    {errors.length} Error{errors.length !== 1 ? 's' : ''} Found
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                {onFix && (
                                    <button
                                        onClick={onFix}
                                        disabled={isFixing}
                                        className={cn(
                                            "px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                                            isFixing
                                                ? "bg-dark-700 text-dark-400 cursor-not-allowed"
                                                : "bg-primary-500 text-white hover:bg-primary-600"
                                        )}
                                    >
                                        {isFixing ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin inline mr-1" />
                                                Fixing...
                                            </>
                                        ) : (
                                            <>
                                                <RefreshCw className="w-4 h-4 inline mr-1" />
                                                Auto-Fix Errors
                                            </>
                                        )}
                                    </button>
                                )}
                                {onDismiss && (
                                    <button
                                        onClick={onDismiss}
                                        className="p-1 text-dark-400 hover:text-dark-200 transition-colors"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                        <div className="p-4 max-h-64 overflow-y-auto space-y-2">
                            {errors.map((error, index) => (
                                <div
                                    key={index}
                                    className="flex items-start gap-2 p-3 bg-dark-800/50 rounded-lg"
                                >
                                    <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                                    <p className="text-sm text-dark-200 font-mono break-words">{error}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Changes Summary */}
                {hasChanges && (
                    <div className="glass-card border-green-500/20 overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-3 bg-green-500/10 border-b border-green-500/20">
                            <div className="flex items-center gap-2">
                                <Check className="w-5 h-5 text-green-400" />
                                <span className="text-sm font-medium text-green-300">
                                    {changes.length} Change{changes.length !== 1 ? 's' : ''} Applied
                                </span>
                            </div>
                            {onDismiss && (
                                <button
                                    onClick={onDismiss}
                                    className="p-1 text-dark-400 hover:text-dark-200 transition-colors"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                        <div className="p-4 max-h-64 overflow-y-auto space-y-3">
                            {changes.slice(0, 10).map((change, index) => (
                                <div
                                    key={index}
                                    className="space-y-2 p-3 bg-dark-800/50 rounded-lg"
                                >
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="text-xs font-medium text-dark-400">
                                            Line {change.line}
                                        </span>
                                    </div>
                                    <div className="space-y-1">
                                        <div className="flex items-start gap-2">
                                            <span className="text-xs text-red-400 font-mono">-</span>
                                            <code className="text-xs text-red-300/80 font-mono break-all">
                                                {change.original}
                                            </code>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className="text-xs text-green-400 font-mono">+</span>
                                            <code className="text-xs text-green-300/80 font-mono break-all">
                                                {change.fixed}
                                            </code>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {changes.length > 10 && (
                                <p className="text-sm text-dark-500 text-center py-2">
                                    ... and {changes.length - 10} more changes
                                </p>
                            )}
                        </div>
                    </div>
                )}
            </motion.div>
        </AnimatePresence>
    );
}
