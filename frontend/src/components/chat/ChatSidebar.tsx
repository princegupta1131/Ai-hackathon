'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
    MessageSquare,
    Code2,
    Image,
    Settings,
    Plus,
    Trash2,
    Sparkles,
    ChevronLeft,
    Home,
    Menu,
    X
} from 'lucide-react';
import { useChatStore, Conversation } from '@/store/chat-store';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { cn, formatRelativeTime, truncate } from '@/lib/utils';

interface ChatSidebarProps {
    isOpen?: boolean;
    onClose?: () => void;
}

const navItems = [
    { icon: Home, label: 'Home', href: '/' },
    { icon: MessageSquare, label: 'Chat', href: '/chat' },
    { icon: Code2, label: 'Generator', href: '/generator' },
    { icon: Image, label: 'Figma', href: '/figma' }, // need to work on it   
];

export function ChatSidebar({ isOpen: externalIsOpen, onClose }: ChatSidebarProps) {
    const pathname = usePathname();
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const {
        conversations,
        currentConversation,
        createConversation,
        setCurrentConversation,
        deleteConversation
    } = useChatStore();

    // Close sidebar on mobile when route changes
    useEffect(() => {
        setIsMobileOpen(false);
    }, [pathname]);

    // Determine if sidebar should be open based on screen size
    const isOpen = externalIsOpen !== undefined ? externalIsOpen : true;

    const handleNewChat = () => {
        createConversation();
        setIsMobileOpen(false);
    };

    const handleSelectConversation = (id: string) => {
        setCurrentConversation(id);
        setIsMobileOpen(false);
    };

    const handleDeleteConversation = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        deleteConversation(id);
    };

    const toggleMobileSidebar = () => {
        setIsMobileOpen(!isMobileOpen);
    };

    return (
        <>
            {/* Mobile Hamburger Button */}
            <button
                onClick={toggleMobileSidebar}
                className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-dark-800/90 backdrop-blur-xl border border-dark-700 rounded-xl text-dark-200 hover:text-white transition-colors"
                aria-label="Toggle sidebar"
            >
                {isMobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

            {/* Mobile Backdrop Overlay */}
            <AnimatePresence>
                {isMobileOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setIsMobileOpen(false)}
                        className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-30"
                    />
                )}
            </AnimatePresence>

            {/* Sidebar */}
            <aside
                className={cn(
                    'sidebar transition-transform duration-300',
                    // Desktop: always visible, Mobile: toggled
                    'lg:translate-x-0',
                    isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                )}
            >
                {/* Logo */}
                <div className="flex items-center gap-3 px-4 py-5 border-b border-dark-800">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="font-bold text-lg">Project SPAN</h1>
                        <p className="text-xs text-dark-500">AI Code Generator</p>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="px-3 py-4 border-b border-dark-800">
                    <div className="space-y-1">
                        {navItems.map((item) => {
                            const isActive = pathname === item.href;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={isActive ? 'nav-item-active' : 'nav-item'}
                                >
                                    <item.icon className="w-5 h-5" />
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </div>
                </nav>

                {/* New Chat Button */}
                <div className="px-3 py-4 border-b border-dark-800">
                    <button
                        onClick={handleNewChat}
                        className="w-full btn-primary justify-center"
                    >
                        <Plus className="w-4 h-4" />
                        New Chat
                    </button>
                </div>

                {/* Conversation History */}
                <div className="flex-1 overflow-y-auto px-3 py-4">
                    <h3 className="text-xs font-medium text-dark-500 uppercase tracking-wider mb-3 px-2">
                        Recent Chats
                    </h3>
                    <div className="space-y-1">
                        {conversations.length === 0 ? (
                            <p className="text-sm text-dark-500 px-2">No conversations yet</p>
                        ) : (
                            conversations.map((conversation) => (
                                <ConversationItem
                                    key={conversation.id}
                                    conversation={conversation}
                                    isActive={currentConversation?.id === conversation.id}
                                    onSelect={() => handleSelectConversation(conversation.id)}
                                    onDelete={(e) => handleDeleteConversation(e, conversation.id)}
                                />
                            ))
                        )}
                    </div>
                </div>

                {/* Settings */}
                <div className="px-3 py-4 border-t border-dark-800">
                    <div className="flex items-center justify-between">
                        <button className="nav-item flex-1">
                            <Settings className="w-5 h-5" />
                            <span>Settings</span>
                        </button>
                        <ThemeToggle />
                    </div>
                </div>
            </aside>
        </>
    );
}

interface ConversationItemProps {
    conversation: Conversation;
    isActive: boolean;
    onSelect: () => void;
    onDelete: (e: React.MouseEvent) => void;
}

function ConversationItem({ conversation, isActive, onSelect, onDelete }: ConversationItemProps) {
    return (
        <motion.button
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            onClick={onSelect}
            className={cn(
                'w-full text-left px-3 py-2.5 rounded-xl transition-all duration-200 group',
                isActive
                    ? 'bg-primary-500/10 border border-primary-500/20'
                    : 'hover:bg-dark-800/50'
            )}
        >
            <div className="flex items-center justify-between gap-2">
                <div className="flex-1 min-w-0">
                    <p className={cn(
                        'text-sm font-medium truncate',
                        isActive ? 'text-primary-300' : 'text-dark-200'
                    )}>
                        {truncate(conversation.title, 25)}
                    </p>
                    <p className="text-xs text-dark-500 mt-0.5">
                        {formatRelativeTime(conversation.updatedAt)}
                    </p>
                </div>
                <button
                    onClick={onDelete}
                    className="opacity-0 group-hover:opacity-100 p-1 text-dark-500 hover:text-red-400 transition-all"
                    title="Delete conversation"
                >
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>
        </motion.button>
    );
}
