/**
 * @file GeminiProvider.js
 * @description Adapter for Google Gemini AI.
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { LLMProvider } from '../core/llm/LLMProvider.js';

export class GeminiProvider extends LLMProvider {
    /**
     * @param {Object} config 
     * @param {string} config.apiKey
     * @param {string} config.model
     */
    constructor(config) {
        super();
        this.client = new GoogleGenerativeAI(config.apiKey);
        this.modelName = config.model;
    }

    /**
     * Generates a response using Gemini's SDK.
     * @param {import('../core/llm/LLMProvider.js').LLMInput} input 
     * @returns {Promise<import('../core/llm/LLMProvider.js').LLMResponse>}
     */
    async generateResponse(input) {
        const { messages, attachments = [], temperature = 0.7, maxTokens = 8192 } = input;

        // Separate system message from history
        const systemMessage = messages.find(m => m.role === 'system');
        const conversationHistory = messages
            .filter(m => m.role !== 'system' && m !== messages[messages.length - 1])
            .map(m => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }]
            }));

        const lastMessage = messages[messages.length - 1].content;

        const model = this.client.getGenerativeModel({
            model: this.modelName,
            systemInstruction: systemMessage ? systemMessage.content : undefined,
        });

        const chat = model.startChat({
            history: conversationHistory,
            generationConfig: {
                temperature,
                maxOutputTokens: maxTokens,
            }
        });

        // Handle multi-modal content for the last message if attachments exist
        let content;
        if (attachments.length > 0) {
            content = [
                lastMessage,
                ...attachments.map(att => ({
                    inlineData: {
                        mimeType: att.mimeType,
                        data: att.data
                    }
                }))
            ];
        } else {
            content = lastMessage;
        }

        const result = await chat.sendMessage(content);
        const response = await result.response;

        return {
            content: response.text(),
            model: this.modelName,
            usage: {
                promptTokens: response.usageMetadata?.promptTokenCount || 0,
                completionTokens: response.usageMetadata?.candidatesTokenCount || 0,
                totalTokens: response.usageMetadata?.totalTokenCount || 0
            }
        };
    }
}
