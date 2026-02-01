/**
 * @file LLMProvider.js
 * @description Mandatory interface for all LLM Provider adapters.
 * Every new provider must implement the generateResponse method.
 */

/**
 * @typedef {Object} Message
 * @property {"system" | "user" | "assistant"} role
 * @property {string} content
 */

/**
 * @typedef {Object} Attachment
 * @property {string} mimeType
 * @property {string} data - Base64 encoded data
 */

/**
 * @typedef {Object} LLMInput
 * @property {Message[]} messages
 * @property {number} [temperature]
 * @property {number} [maxTokens]
 * @property {Attachment[]} [attachments]
 */

/**
 * @typedef {Object} LLMResponse
 * @property {string} content - The text response from the model
 * @property {Object} [usage] - Token usage data
 * @property {number} usage.promptTokens
 * @property {number} usage.completionTokens
 * @property {number} usage.totalTokens
 * @property {string} [model] - The actual model used
 */

export class LLMProvider {
    /**
     * Generates a response based on the provided input.
     * @param {LLMInput} input 
     * @returns {Promise<LLMResponse>}
     * @abstract
     */
    async generateResponse(input) {
        throw new Error("Method 'generateResponse()' must be implemented.");
    }
}
