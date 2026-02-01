/**
 * @file ai.config.js
 * @description Centralized configuration for AI providers. 
 * This is the ONLY place where process.env for AI keys should be accessed.
 */

import dotenv from 'dotenv';
dotenv.config();

export const AI_CONFIG = {
    /**
     * Currently active provider
     * Possible values: 'openai' | 'claude' | 'gemini'
     */
    activeProvider: (process.env.AI_PROVIDER || 'gemini').trim(),

    providers: {
        openai: {
            apiKey: process.env.OPENAI_API_KEY,
            model: process.env.OPENAI_MODEL || 'gpt-4o',
            baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
        },
        claude: {
            apiKey: process.env.CLAUDE_API_KEY,
            model: process.env.CLAUDE_MODEL || 'claude-3-5-sonnet-20240620',
            baseUrl: process.env.CLAUDE_BASE_URL || 'https://api.anthropic.com/v1',
        },
        gemini: {
            apiKey: process.env.GEMINI_API_KEY,
            model: process.env.GEMINI_MODEL || 'gemini-3-flash',
            // Gemini SDK handles its own base URL usually, but good to have for consistency
        }
    }
};
