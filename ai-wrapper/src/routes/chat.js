/**
 * Chat Route Handler
 * Handles chat conversations with optional image attachments
 */

import { AgentOrchestrator } from '../core/agent/AgentOrchestrator.js';
import { CHAT_PROMPT } from '../prompts.js';

// Logging helper
const log = {
    divider: () => console.log('\n' + '═'.repeat(60)),
    section: (title) => console.log(`\n${'─'.repeat(20)} ${title} ${'─'.repeat(20)}`),
    info: (msg) => console.log(`   ℹ️  ${msg}`),
    success: (msg) => console.log(`   ✅ ${msg}`),
    error: (msg) => console.log(`   ❌ ${msg}`),
    data: (label, value) => console.log(`   📦 ${label}: ${typeof value === 'object' ? JSON.stringify(value).slice(0, 100) + '...' : value}`),
};

export async function handleChat(req, res) {
    const startTime = Date.now();

    log.divider();
    console.log('🗨️  CHAT API CALLED (Provider Agnostic)');
    log.divider();

    try {
        // ─────────────────── STEP 1: Extract Request Data ───────────────────
        log.section('Step 1: Extracting Request Data');

        let message, conversationHistory;

        if (req.is('multipart/form-data') || req.files) {
            message = req.body.message;
            conversationHistory = req.body.conversationHistory
                ? JSON.parse(req.body.conversationHistory)
                : [];
        } else {
            message = req.body.message;
            conversationHistory = req.body.conversationHistory || [];
        }

        const images = req.files || [];
        const hasImages = images.length > 0;

        if (!message && !hasImages) {
            log.error('No message or images provided in request body');
            return res.status(400).json({
                success: false,
                error: 'Missing message',
                message: 'Please provide a message or images in the request',
            });
        }

        log.info(`User message: "${message ? message.slice(0, 50) + (message.length > 50 ? '...' : '') : '(no text)'}"`);
        log.info(`Conversation history: ${conversationHistory.length} previous messages`);
        log.info(`Images attached: ${images.length}`);

        // ─────────────────── STEP 2: Initialize Orchestrator ───────────────────
        log.section('Step 2: Initializing Agent Orchestrator');
        const orchestrator = new AgentOrchestrator();
        log.success('Orchestrator initialized with active provider from config');

        // ─────────────────── STEP 3: Process Request ───────────────────
        log.section('Step 3: Processing Request');

        const attachments = images.map(img => ({
            mimeType: img.mimetype,
            data: img.buffer.toString('base64')
        }));

        const messages = [
            { role: 'system', content: CHAT_PROMPT.system },
            ...conversationHistory,
            { role: 'user', content: message || 'Analyze the attached image(s).' }
        ];

        log.info('Calling Orchestrator...');
        const result = await orchestrator.run({
            messages,
            attachments: attachments.length > 0 ? attachments : undefined
        });

        log.success('Received normalized response!');
        log.info(`Response length: ${result.content.length} characters`);

        // ─────────────────── Final Step: Return Response ───────────────────
        log.section('Final Step: Sending Response to Client');

        const responseData = {
            success: true,
            data: {
                message: result.content,
                role: 'assistant',
                timestamp: new Date().toISOString(),
                tokens: result.usage?.totalTokens,
                model: result.model,
                hadImages: hasImages,
                imageCount: images.length,
            },
        };

        const duration = Date.now() - startTime;
        log.success(`Chat completed in ${duration}ms`);
        log.divider();

        return res.json(responseData);

    } catch (error) {
        log.section('ERROR OCCURRED');
        log.error(`Error message: ${error.message}`);

        const duration = Date.now() - startTime;
        log.error(`Failed after ${duration}ms`);
        log.divider();

        return res.status(500).json({
            success: false,
            error: 'Chat failed',
            message: error.message,
        });
    }
}

