'use client';

import React, { useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChatSidebar } from '@/components/chat/ChatSidebar';
import { ChatMessages } from '@/components/chat/ChatMessages';
import { ChatInput } from '@/components/chat/ChatInput';
import { useChatStore } from '@/store/chat-store';
import apiClient from '@/lib/api-client';
import {
    MessageSquare,
    Sparkles,
    Settings,
    ChevronDown,
    Zap,
    Code2,
    FileText,
    Lightbulb,
    PenTool,
    MoreHorizontal,
    Share,
    Trash2,
    Edit3
} from 'lucide-react';
import { cn } from '@/lib/utils';

/** AI Model configuration */
interface Model {
    /** Unique model identifier */
    id: string;
    /** Display name */
    name: string;
    /** Short description */
    description: string;
    /** Icon component */
    icon: React.ElementType;
}

const models: Model[] = [
    { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', description: 'Fast & efficient', icon: Zap },
    { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', description: 'Balanced performance', icon: Sparkles },
];

/** Main chat page component with conversation UI */
export default function ChatPage() {
    const {
        currentConversation,
        isLoading,
        addMessage,
        setLoading,
        setError,
        createConversation,
        deleteConversation,
        updateConversationTitle
    } = useChatStore();

    const [selectedModel, setSelectedModel] = useState<Model>(models[0]);
    const [showModelDropdown, setShowModelDropdown] = useState(false);
    const [showOptionsMenu, setShowOptionsMenu] = useState(false);
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [editedTitle, setEditedTitle] = useState('');

    /**
     * Sends a message to the AI and handles the response
     * @param content - Message text content
     * @param files - Optional attached files
     */
    const handleSendMessage = useCallback(async (content: string, files?: File[]) => {
        // Ensure we have a conversation
        if (!currentConversation) {
            createConversation();
        }

        // Check if there are image files attached
        const imageFiles = files?.filter(f => f.type.startsWith('image/')) || [];

        // Convert images to data URLs for display
        const attachments = await Promise.all(
            imageFiles.map(async (file) => {
                return new Promise<{ type: 'image' | 'file'; url: string; name: string }>((resolve) => {
                    const reader = new FileReader();
                    reader.onloadend = () => {
                        resolve({
                            type: 'image',
                            url: reader.result as string,
                            name: file.name
                        });
                    };
                    reader.readAsDataURL(file);
                });
            })
        );

        addMessage({
            role: 'user',
            content,
            attachments: attachments.length > 0 ? attachments : undefined
        });
        setLoading(true);
        setError(null);

        try {
            // Prepare conversation history
            const history = (currentConversation?.messages || []).map(msg => ({
                role: msg.role,
                content: msg.content,
            }));

            let response;

            // Use chatWithImages if there are image attachments
            if (imageFiles.length > 0) {
                response = await apiClient.chatWithImages(
                    content,
                    imageFiles,
                    history
                );
            } else {
                // Call regular API
                response = await apiClient.chat({
                    message: content,
                    conversationHistory: history,
                });
            }

            if (response.success && response.data) {
                addMessage({
                    role: 'assistant',
                    content: response.data.message,
                });
            } else {
                throw new Error(response.message || 'Failed to get response');
            }
        } catch (error) {
            console.error('Chat error:', error);
            setError(error instanceof Error ? error.message : 'Something went wrong');
            addMessage({
                role: 'assistant',
                content: 'Sorry, I encountered an error. Please try again.',
            });
        } finally {
            setLoading(false);
        }
    }, [currentConversation, addMessage, setLoading, setError, createConversation]);

    /** Opens title editing mode */
    const handleEditTitle = () => {
        setEditedTitle(currentConversation?.title || 'New Chat');
        setIsEditingTitle(true);
        setShowOptionsMenu(false);
    };

    /** Saves the edited conversation title */
    const handleSaveTitle = () => {
        if (currentConversation && editedTitle.trim()) {
            updateConversationTitle(currentConversation.id, editedTitle.trim());
        }
        setIsEditingTitle(false);
    };

    /** Deletes the current conversation */
    const handleDeleteChat = () => {
        if (currentConversation) {
            deleteConversation(currentConversation.id);
        }
        setShowOptionsMenu(false);
    };

    const messages = currentConversation?.messages || [];

    return (
        <div className="flex h-screen w-full bg-dark-950">
            {/* Sidebar */}
            <ChatSidebar />

            {/* Main Chat Area */}
            <main className="flex-1 flex flex-col lg:ml-64">
                {/* ChatGPT-style Header */}
                <header className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 py-3 border-b border-dark-800/50 bg-dark-900/80 backdrop-blur-xl">
                    {/* Left: Model Selector */}
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <button
                                onClick={() => setShowModelDropdown(!showModelDropdown)}
                                className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-dark-800/50 transition-colors"
                            >
                                <selectedModel.icon className="w-5 h-5 text-primary-400" />
                                <span className="font-semibold text-dark-100">{selectedModel.name}</span>
                                <ChevronDown className={cn(
                                    "w-4 h-4 text-dark-400 transition-transform",
                                    showModelDropdown && "rotate-180"
                                )} />
                            </button>

                            {/* Model Dropdown */}
                            <AnimatePresence>
                                {showModelDropdown && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        className="absolute top-full left-0 mt-2 w-64 bg-dark-800 border border-dark-700/50 rounded-xl shadow-xl overflow-hidden z-50"
                                    >
                                        {models.map((model) => (
                                            <button
                                                key={model.id}
                                                onClick={() => {
                                                    setSelectedModel(model);
                                                    setShowModelDropdown(false);
                                                }}
                                                className={cn(
                                                    "w-full flex items-center gap-3 px-4 py-3 hover:bg-dark-700/50 transition-colors",
                                                    selectedModel.id === model.id && "bg-primary-500/10"
                                                )}
                                            >
                                                <model.icon className={cn(
                                                    "w-5 h-5",
                                                    selectedModel.id === model.id ? "text-primary-400" : "text-dark-400"
                                                )} />
                                                <div className="text-left">
                                                    <p className="font-medium text-dark-100">{model.name}</p>
                                                    <p className="text-xs text-dark-500">{model.description}</p>
                                                </div>
                                            </button>
                                        ))}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>

                    {/* Center: Chat Title */}
                    <div className="flex-1 flex justify-center">
                        {isEditingTitle ? (
                            <input
                                type="text"
                                value={editedTitle}
                                onChange={(e) => setEditedTitle(e.target.value)}
                                onBlur={handleSaveTitle}
                                onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                                className="bg-transparent border-b border-primary-500 text-dark-100 text-center font-medium focus:outline-none max-w-xs"
                                autoFocus
                            />
                        ) : (
                            <div className="flex items-center gap-2">
                                <h2 className="font-medium text-dark-200 text-sm truncate max-w-xs">
                                    {currentConversation?.title || 'New Chat'}
                                </h2>
                                {messages.length > 0 && (
                                    <span className="text-xs text-dark-500 bg-dark-800/50 px-2 py-0.5 rounded-full">
                                        {messages.length} messages
                                    </span>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-2">
                        <button
                            className="p-2 text-dark-400 hover:text-dark-200 hover:bg-dark-800/50 rounded-lg transition-colors"
                            title="Share"
                        >
                            <Share className="w-5 h-5" />
                        </button>

                        <div className="relative">
                            <button
                                onClick={() => setShowOptionsMenu(!showOptionsMenu)}
                                className="p-2 text-dark-400 hover:text-dark-200 hover:bg-dark-800/50 rounded-lg transition-colors"
                            >
                                <MoreHorizontal className="w-5 h-5" />
                            </button>

                            {/* Options Menu */}
                            <AnimatePresence>
                                {showOptionsMenu && (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className="absolute top-full right-0 mt-2 w-48 bg-dark-800 border border-dark-700/50 rounded-xl shadow-xl overflow-hidden z-50"
                                    >
                                        <button
                                            onClick={handleEditTitle}
                                            className="w-full flex items-center gap-3 px-4 py-3 text-dark-200 hover:bg-dark-700/50 transition-colors"
                                        >
                                            <Edit3 className="w-4 h-4" />
                                            <span className="text-sm">Rename</span>
                                        </button>
                                        <button
                                            onClick={handleDeleteChat}
                                            className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:bg-red-500/10 transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                            <span className="text-sm">Delete chat</span>
                                        </button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </header>

                {/* Messages Area */}
                {messages.length === 0 ? (
                    <WelcomeScreen onExampleClick={handleSendMessage} modelName={selectedModel.name} />
                ) : (
                    <ChatMessages messages={messages} isLoading={isLoading} />
                )}

                {/* Input Area */}
                <ChatInput
                    onSend={handleSendMessage}
                    isLoading={isLoading}
                    placeholder={`Message ${selectedModel.name}...`}
                />
            </main>
        </div>
    );
}

/**
 * Initial welcome screen with capabilities and example prompts
 * @param onExampleClick - Handler for example prompt clicks
 * @param modelName - Current model name for display
 */
function WelcomeScreen({
    onExampleClick,
    modelName
}: {
    onExampleClick: (msg: string) => void;
    modelName: string;
}) {
    const capabilities = [
        {
            icon: Code2,
            title: 'Generate Code',
            description: 'Create components, schemas, and full applications',
            color: 'text-blue-400',
            bgColor: 'bg-blue-500/10',
            borderColor: 'border-blue-500/20'
        },
        {
            icon: FileText,
            title: 'Explain Code',
            description: 'Understand complex code and documentation',
            color: 'text-green-400',
            bgColor: 'bg-green-500/10',
            borderColor: 'border-green-500/20'
        },
        {
            icon: Lightbulb,
            title: 'Get Ideas',
            description: 'Brainstorm solutions and architectures',
            color: 'text-yellow-400',
            bgColor: 'bg-yellow-500/10',
            borderColor: 'border-yellow-500/20'
        },
        {
            icon: PenTool,
            title: 'Debug & Fix',
            description: 'Find and fix bugs in your code',
            color: 'text-purple-400',
            bgColor: 'bg-purple-500/10',
            borderColor: 'border-purple-500/20'
        },
    ];

    const examples = [
        'Create a user registration form with validation',
        'Generate a REST API with Express and TypeScript',
        'Build a responsive dashboard layout',
        'Help me debug this React component',
    ];

    return (
        <div className="flex-1 flex flex-col items-center justify-center p-6 overflow-y-auto">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-3xl w-full text-center"
            >
                {/* Logo & Title */}
                <div className="mb-8">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500/20 to-secondary-500/20 flex items-center justify-center mx-auto mb-4 border border-primary-500/20">
                        <Sparkles className="w-10 h-10 text-primary-400" />
                    </div>
                    <h1 className="text-3xl font-bold text-dark-100 mb-2">
                        How can I help you today?
                    </h1>
                    <p className="text-dark-400">
                        Powered by {modelName}
                    </p>
                </div>

                {/* Capabilities Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    {capabilities.map((cap, index) => (
                        <motion.div
                            key={cap.title}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className={cn(
                                "p-4 rounded-xl border transition-all cursor-default",
                                cap.bgColor,
                                cap.borderColor,
                                "hover:scale-105"
                            )}
                        >
                            <cap.icon className={cn("w-6 h-6 mx-auto mb-2", cap.color)} />
                            <h3 className="font-semibold text-dark-100 text-sm mb-1">{cap.title}</h3>
                            <p className="text-xs text-dark-400">{cap.description}</p>
                        </motion.div>
                    ))}
                </div>

                {/* Example Prompts */}
                <div className="space-y-3">
                    <p className="text-sm text-dark-500 mb-3">Try an example:</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {examples.map((example, index) => (
                            <motion.button
                                key={index}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.3 + index * 0.1 }}
                                onClick={() => onExampleClick(example)}
                                className="text-left p-4 rounded-xl bg-dark-800/50 border border-dark-700/50 hover:border-primary-500/30 hover:bg-dark-800 transition-all group"
                            >
                                <p className="text-sm text-dark-300 group-hover:text-dark-100 transition-colors">
                                    {example}
                                </p>
                                <span className="text-xs text-dark-500 group-hover:text-primary-400 transition-colors mt-1 inline-block">
                                    → Click to try
                                </span>
                            </motion.button>
                        ))}
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
