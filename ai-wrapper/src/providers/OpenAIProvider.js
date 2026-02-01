/**
 * @file OpenAIProvider.js
 * @description Adapter for OpenAI API.
 */

import { LLMProvider } from '../core/llm/LLMProvider.js';

export class OpenAIProvider extends LLMProvider {
    /**
     * @param {Object} config 
     * @param {string} config.apiKey
     * @param {string} config.model
     * @param {string} config.baseUrl
     */
    constructor(config) {
        super();
        this.apiKey = config.apiKey;
        this.modelName = config.model;
        this.baseUrl = config.baseUrl;
    }

    /**
     * Generates a response using OpenAI Chat Completions API.
     * @param {import('../core/llm/LLMProvider.js').LLMInput} input 
     * @returns {Promise<import('../core/llm/LLMProvider.js').LLMResponse>}
     */
    async generateResponse(input) {
        const { messages, temperature = 0.7, maxTokens = 2048 } = input;

        const response = await fetch(`${this.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`,
            },
            body: JSON.stringify({
                model: this.modelName,
                messages: messages, // OpenAI format matches our generic format
                temperature,
                max_tokens: maxTokens,
            }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`OpenAI API error: ${response.status} ${errorData.error?.message || response.statusText}`);
        }

        const data = await response.json();

        return {
            content: data.choices[0].message.content,
            model: data.model,
            usage: {
                promptTokens: data.usage?.prompt_tokens || 0,
                completionTokens: data.usage?.completion_tokens || 0,
                totalTokens: data.usage?.total_tokens || 0
            }
        };
    }
}
