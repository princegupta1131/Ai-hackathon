/**
 * @file ProviderFactory.js
 * @description Factory for creating LLM provider instances.
 * This is the ONLY place that knows about specific provider implementations.
 */

import { AI_CONFIG } from '../../config/ai.config.js';
import { GeminiProvider } from '../../providers/GeminiProvider.js';
import { OpenAIProvider } from '../../providers/OpenAIProvider.js';
import { ClaudeProvider } from '../../providers/ClaudeProvider.js';

/**
 * Creates an instance of the active LLM provider based on config.
 * @returns {import('./LLMProvider.js').LLMProvider}
 * @throws {Error} If provider is unsupported or misconfigured.
 */
export function createLLMProvider() {
    const providerType = AI_CONFIG.activeProvider;
    const config = AI_CONFIG.providers[providerType];

    if (!config || !config.apiKey) {
        throw new Error(`AI Provider '${providerType}' is not configured properly (missing API key).`);
    }

    switch (providerType) {
        case 'gemini':
            return new GeminiProvider(config);
        case 'openai':
            return new OpenAIProvider(config);
        case 'claude':
            return new ClaudeProvider(config);
        default:
            throw new Error(`Unsupported AI provider: ${providerType}`);
    }
}
