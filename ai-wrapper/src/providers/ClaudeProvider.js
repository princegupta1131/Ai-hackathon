/**
 * @file ClaudeProvider.js
 * @description Adapter for Anthropic Claude API.
 */

import { LLMProvider } from '../core/llm/LLMProvider.js';

export class ClaudeProvider extends LLMProvider {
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
     * Generates a response using Anthropic's Messages API.
     * @param {import('../core/llm/LLMProvider.js').LLMInput} input 
     * @returns {Promise<import('../core/llm/LLMProvider.js').LLMResponse>}
     */
    async generateResponse(input) {
        const { messages, temperature = 0.7, maxTokens = 4096 } = input;

        // Anthropic treats system prompts separately
        const systemMessage = messages.find(m => m.role === 'system');
        const chatMessages = messages.filter(m => m.role !== 'system');

        const response = await fetch(`${this.baseUrl}/messages`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': this.apiKey,
                'anthropic-version': '2023-06-01',
            },
            body: JSON.stringify({
                model: this.modelName,
                system: systemMessage ? systemMessage.content : undefined,
                messages: chatMessages,
                max_tokens: maxTokens,
                temperature: temperature,
            }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`Claude API error: ${response.status} ${errorData.error?.message || response.statusText}`);
        }

        const data = await response.json();

        return {
            content: data.content[0].text,
            model: data.model,
            usage: {
                promptTokens: data.usage?.input_tokens || 0,
                completionTokens: data.usage?.output_tokens || 0,
                totalTokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0)
            }
        };
    }
}
