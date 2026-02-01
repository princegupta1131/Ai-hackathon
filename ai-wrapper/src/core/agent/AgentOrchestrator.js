/**
 * @file AgentOrchestrator.js
 * @description The core brain of the platform. Orchestrates LLM calls and handles normalization.
 */

import { createLLMProvider } from '../llm/ProviderFactory.js';

export class AgentOrchestrator {
    /**
     * @param {import('../llm/LLMProvider.js').LLMProvider} [provider] - Optional provider override
     */
    constructor(provider) {
        // Uses the factory if no provider is injected
        this.provider = provider || createLLMProvider();
    }

    /**
     * Runs a prompt through the orchestrated provider.
     * Handles top-level error normalization and logging.
     * @param {import('../llm/LLMProvider.js').LLMInput} input 
     * @returns {Promise<import('../llm/LLMProvider.js').LLMResponse>}
     */
    async run(input) {
        try {
            // Future: Add observability, retries, or multi-step logic here
            const response = await this.provider.generateResponse(input);

            console.log(`[AgentOrchestrator] Response generated using model: ${response.model}`);
            return response;
        } catch (error) {
            const providerName = this.provider?.constructor?.name || 'Unknown';
            console.error(`[AgentOrchestrator] Error from ${providerName}: ${error.message}`);

            if (error.stack) {
                console.error(error.stack);
            }

            // Provide a user-friendly normalized error message for production
            throw new Error("I'm sorry, I'm having trouble communicating with the AI service. Please try again later.");
        }
    }
}
