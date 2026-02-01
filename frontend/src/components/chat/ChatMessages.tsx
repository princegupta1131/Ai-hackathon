'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    User,
    Bot,
    Copy,
    Check,
    ThumbsUp,
    ThumbsDown,
    RotateCcw,
    Volume2,
    Sparkles
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useThemeStore } from '@/store/theme-store';
import { Message } from '@/store/chat-store';
import { cn, formatDate, copyToClipboard } from '@/lib/utils';
import { StaticPreview } from '../generator/StaticPreview';

/**
 * Extract schema from AI response if present
 * Looks for <!-- SCHEMA {...} --> comment
 */
function extractSchema(content: string): any | null {
    const schemaMatch = content.match(/<!--\s*SCHEMA\s*([\s\S]*?)-->/i);
    if (!schemaMatch) return null;

    try {
        return JSON.parse(schemaMatch[1].trim());
    } catch (e) {
        console.error('Failed to parse schema:', e);
        return null;
    }
}

/**
 * Remove schema comment from content for display
 */
function removeSchemaComment(content: string): string {
    return content.replace(/<!--\s*SCHEMA[\s\S]*?-->/gi, '').trim();
}

/** Props for ChatMessages component */
interface ChatMessagesProps {
    /** Array of chat messages to render */
    messages: Message[];
    /** Shows typing indicator when AI is responding */
    isLoading?: boolean;
}

/**
 * Renders the chat conversation area with all messages
 * @param messages - Chat history to display
 * @param isLoading - Shows typing animation when true
 */
export function ChatMessages({ messages, isLoading }: ChatMessagesProps) {
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoading]);

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading, scrollToBottom]);

    return (
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="max-w-3xl mx-auto space-y-6">
                <AnimatePresence>
                    {messages.map((message, index) => (
                        <ChatMessage
                            key={message.id}
                            message={message}
                            isLast={index === messages.length - 1}
                        />
                    ))}

                    {isLoading && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="flex gap-4"
                        >
                            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500/20 to-secondary-500/20 flex items-center justify-center flex-shrink-0 border border-primary-500/20">
                                <Sparkles className="w-5 h-5 text-primary-400" />
                            </div>
                            <div className="flex-1">
                                <div className="text-sm font-medium text-primary-400 mb-2">SPAN AI</div>
                                <div className="chat-bubble-assistant">
                                    <TypingIndicator />
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
                <div ref={messagesEndRef} />
            </div>
        </div>
    );
}

/**
 * Renders a single chat message bubble with actions
 * @param message - The message object to render
 * @param isLast - Whether this is the last message in the list
 */
function ChatMessage({ message, isLast }: { message: Message; isLast: boolean }) {
    const isUser = message.role === 'user';
    const [copied, setCopied] = useState(false);
    const [liked, setLiked] = useState<boolean | null>(null);
    const [codeCopied, setCodeCopied] = useState<string | null>(null);
    const [showPreview, setShowPreview] = useState(true);
    const { resolvedTheme } = useThemeStore();

    // Extract schema from message content if it's an AI response
    const schema = !isUser ? extractSchema(message.content) : null;
    const displayContent = !isUser && schema ? removeSchemaComment(message.content) : message.content;


    /** Copies entire message content to clipboard */
    const handleCopy = async () => {
        const success = await copyToClipboard(message.content);
        if (success) {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleCodeCopy = async (code: string, id: string) => {
        const success = await copyToClipboard(code);
        if (success) {
            setCodeCopied(id);
            setTimeout(() => setCodeCopied(null), 2000);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="group"
        >
            <div className={cn('flex gap-4', isUser ? 'flex-row-reverse' : '')}>
                {isUser ? (
                    <div className="w-9 h-9 rounded-lg bg-secondary-500/20 flex items-center justify-center flex-shrink-0 border border-secondary-500/20">
                        <User className="w-5 h-5 text-secondary-400" />
                    </div>
                ) : (
                    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500/20 to-secondary-500/20 flex items-center justify-center flex-shrink-0 border border-primary-500/20">
                        <Sparkles className="w-5 h-5 text-primary-400" />
                    </div>
                )}

                <div className={cn('flex-1 min-w-0', isUser && 'flex flex-col items-end')}>
                    <div className="text-sm font-medium mb-2 text-dark-400">
                        {isUser ? 'You' : 'SPAN AI'}
                    </div>

                    <div className={cn(
                        'rounded-2xl',
                        isUser
                            ? 'bg-secondary-500/10 border border-secondary-500/20 px-4 py-3 max-w-[85%]'
                            : 'w-full'
                    )}>
                        {isUser ? (
                            <>
                                <p className="whitespace-pre-wrap break-words text-dark-100">{message.content}</p>
                                {/* Render image attachments */}
                                {message.attachments && message.attachments.length > 0 && (
                                    <div className={cn(
                                        "mt-3 grid gap-2",
                                        message.attachments.length === 1 ? "grid-cols-1" : "grid-cols-2"
                                    )}>
                                        {message.attachments.map((attachment, idx) => (
                                            attachment.type === 'image' && (
                                                <img
                                                    key={idx}
                                                    src={attachment.url}
                                                    alt={attachment.name}
                                                    className="rounded-lg max-w-full h-auto border border-dark-700/50 cursor-pointer hover:opacity-90 transition-opacity"
                                                    onClick={() => window.open(attachment.url, '_blank')}
                                                />
                                            )
                                        ))}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="prose prose-invert prose-sm max-w-none">
                                <ReactMarkdown
                                    components={{
                                        code({ className, children, ...props }) {
                                            const match = /language-(\w+)/.exec(className || '');
                                            const isInline = !match;
                                            const codeString = String(children).replace(/\n$/, '');
                                            const codeId = `${message.id}-${codeString.slice(0, 20)}`;

                                            if (isInline) {
                                                return (
                                                    <code
                                                        className="px-1.5 py-0.5 bg-dark-800 rounded text-primary-300 text-sm font-mono"
                                                        {...props}
                                                    >
                                                        {children}
                                                    </code>
                                                );
                                            }

                                            return (
                                                <div className="code-block my-4 rounded-xl overflow-hidden border border-dark-700/50">
                                                    <div className="flex items-center justify-between px-4 py-2 bg-dark-800/80 border-b border-dark-700/50">
                                                        <div className="flex items-center gap-2">
                                                            <div className="flex gap-1.5">
                                                                <div className="w-3 h-3 rounded-full bg-red-500/60" />
                                                                <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
                                                                <div className="w-3 h-3 rounded-full bg-green-500/60" />
                                                            </div>
                                                            <span className="text-xs text-dark-400 font-medium ml-2">
                                                                {match[1]}
                                                            </span>
                                                        </div>
                                                        <button
                                                            onClick={() => handleCodeCopy(codeString, codeId)}
                                                            className={cn(
                                                                "flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-all",
                                                                codeCopied === codeId
                                                                    ? "text-green-400 bg-green-500/10"
                                                                    : "text-dark-400 hover:text-dark-200 hover:bg-dark-700/50"
                                                            )}
                                                        >
                                                            {codeCopied === codeId ? (
                                                                <>
                                                                    <Check className="w-3.5 h-3.5" />
                                                                    Copied!
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Copy className="w-3.5 h-3.5" />
                                                                    Copy code
                                                                </>
                                                            )}
                                                        </button>
                                                    </div>
                                                    <div className="bg-dark-900/50">
                                                        <SyntaxHighlighter
                                                            style={resolvedTheme === 'light' ? oneLight : oneDark}
                                                            language={match[1]}
                                                            PreTag="div"
                                                            showLineNumbers
                                                            customStyle={{
                                                                margin: 0,
                                                                padding: '1rem',
                                                                background: 'transparent',
                                                                fontSize: '0.875rem',
                                                            }}
                                                            lineNumberStyle={{
                                                                minWidth: '2.5em',
                                                                paddingRight: '1em',
                                                                color: '#4a5568',
                                                                userSelect: 'none',
                                                            }}
                                                        >
                                                            {codeString}
                                                        </SyntaxHighlighter>
                                                    </div>
                                                </div>
                                            );
                                        },
                                        p({ children }) {
                                            return <p className="mb-4 text-dark-200 leading-relaxed">{children}</p>;
                                        },
                                        ul({ children }) {
                                            return <ul className="mb-4 ml-4 space-y-2 list-disc text-dark-200">{children}</ul>;
                                        },
                                        ol({ children }) {
                                            return <ol className="mb-4 ml-4 space-y-2 list-decimal text-dark-200">{children}</ol>;
                                        },
                                        li({ children }) {
                                            return <li className="text-dark-200">{children}</li>;
                                        },
                                        h1({ children }) {
                                            return <h1 className="text-xl font-bold mb-4 text-dark-100">{children}</h1>;
                                        },
                                        h2({ children }) {
                                            return <h2 className="text-lg font-bold mb-3 text-dark-100">{children}</h2>;
                                        },
                                        h3({ children }) {
                                            return <h3 className="text-base font-semibold mb-2 text-dark-100">{children}</h3>;
                                        },
                                        strong({ children }) {
                                            return <strong className="font-semibold text-dark-100">{children}</strong>;
                                        },
                                        a({ href, children }) {
                                            return (
                                                <a
                                                    href={href}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-primary-400 hover:text-primary-300 underline"
                                                >
                                                    {children}
                                                </a>
                                            );
                                        },
                                        blockquote({ children }) {
                                            return (
                                                <blockquote className="border-l-4 border-primary-500/50 pl-4 my-4 text-dark-300 italic">
                                                    {children}
                                                </blockquote>
                                            );
                                        },
                                    }}
                                >
                                    {displayContent}
                                </ReactMarkdown>

                                {/* Render UI Preview if schema exists */}
                                {schema && (
                                    <div className="mt-4 border-t border-dark-700/30 pt-4">
                                        <button
                                            onClick={() => setShowPreview(!showPreview)}
                                            className="flex items-center gap-2 text-sm font-medium text-primary-400 hover:text-primary-300 mb-3 transition-colors"
                                        >
                                            <span>{showPreview ? '▼' : '▶'}</span>
                                            <span>UI Preview</span>
                                        </button>
                                        {showPreview && (
                                            <div className="bg-dark-800/40 border border-dark-700/50 rounded-lg p-4">
                                                <StaticPreview schema={schema} code="" />
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {!isUser && (
                        <div className="flex items-center gap-1 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                                onClick={handleCopy}
                                className={cn(
                                    "p-2 rounded-lg transition-colors",
                                    copied
                                        ? "text-green-400 bg-green-500/10"
                                        : "text-dark-500 hover:text-dark-300 hover:bg-dark-800/50"
                                )}
                                title="Copy response"
                            >
                                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            </button>
                            <button
                                onClick={() => setLiked(true)}
                                className={cn(
                                    "p-2 rounded-lg transition-colors",
                                    liked === true
                                        ? "text-green-400 bg-green-500/10"
                                        : "text-dark-500 hover:text-dark-300 hover:bg-dark-800/50"
                                )}
                                title="Good response"
                            >
                                <ThumbsUp className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setLiked(false)}
                                className={cn(
                                    "p-2 rounded-lg transition-colors",
                                    liked === false
                                        ? "text-red-400 bg-red-500/10"
                                        : "text-dark-500 hover:text-dark-300 hover:bg-dark-800/50"
                                )}
                                title="Bad response"
                            >
                                <ThumbsDown className="w-4 h-4" />
                            </button>
                            <button
                                className="p-2 rounded-lg text-dark-500 hover:text-dark-300 hover:bg-dark-800/50 transition-colors"
                                title="Regenerate"
                            >
                                <RotateCcw className="w-4 h-4" />
                            </button>
                            <span className="text-xs text-dark-600 ml-2">
                                {formatDate(message.timestamp)}
                            </span>
                        </div>
                    )}

                    {isUser && (
                        <span className="text-xs text-dark-500 mt-2">
                            {formatDate(message.timestamp)}
                        </span>
                    )}
                </div>
            </div>
        </motion.div>
    );
}

/** Animated typing indicator shown while AI generates response */
function TypingIndicator() {
    return (
        <div className="flex items-center gap-1 py-2">
            <motion.div
                className="w-2 h-2 rounded-full bg-primary-400"
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: 0 }}
            />
            <motion.div
                className="w-2 h-2 rounded-full bg-primary-400"
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: 0.2 }}
            />
            <motion.div
                className="w-2 h-2 rounded-full bg-primary-400"
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: 0.4 }}
            />
            <span className="text-sm text-dark-400 ml-2">Thinking...</span>
        </div>
    );
}
