/**
 * Gemini Client
 * Centralized client for all Gemini API interactions
 */

import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Create and configure the Gemini client
 */
export function createGeminiClient() {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        throw new Error('GEMINI_API_KEY environment variable is not set');
    }

    return new GoogleGenerativeAI(apiKey);
}

/**
 * Get the configured model name from environment or use default
 */
export function getModelName() {
    return process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp';
}

/**
 * Generate chat response with conversation history
 */
export async function generateChatResponse(client, options) {
    const { systemPrompt, history = [], userMessage, context = {} } = options;

    const model = client.getGenerativeModel({
        model: getModelName(),
        systemInstruction: systemPrompt
    });

    const chat = model.startChat({
        history,
        generationConfig: {
            temperature: 0.7,
            topP: 0.8,
            topK: 40,
            maxOutputTokens: 8192,
        }
    });

    const result = await chat.sendMessage(userMessage);
    const response = await result.response;

    return {
        text: response.text(),
        usageMetadata: response.usageMetadata
    };
}

/**
 * Generate content (single prompt, no history)
 */
export async function generateContent(client, options) {
    const { prompt, responseType = 'text' } = options;

    const model = client.getGenerativeModel({
        model: getModelName(),
        generationConfig: {
            temperature: responseType === 'json' ? 0.1 : 0.7,
            topP: 0.8,
            topK: 40,
            maxOutputTokens: 8192,
        }
    });

    const result = await model.generateContent(prompt);
    const response = await result.response;

    return {
        text: response.text(),
        usageMetadata: response.usageMetadata
    };
}

/**
 * Generate content with image input
 */
export async function generateContentWithImage(client, options) {
    const { prompt, image } = options;

    const model = client.getGenerativeModel({
        model: getModelName(),
        generationConfig: {
            temperature: 0.1,
            topP: 0.8,
            topK: 40,
            maxOutputTokens: 8192,
        }
    });

    const imagePart = {
        inlineData: {
            mimeType: image.mimeType,
            data: image.data
        }
    };

    const result = await model.generateContent([prompt, imagePart]);
    const response = await result.response;

    return {
        text: response.text(),
        usageMetadata: response.usageMetadata
    };
}
