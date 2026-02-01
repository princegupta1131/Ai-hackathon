/**
 * Generate Schema Route Handler
 * Converts natural language requirements to structured JSON schema
 */

import { AgentOrchestrator } from '../core/agent/AgentOrchestrator.js';
import { SCHEMA_GENERATION_PROMPT } from '../prompts.js';
import { validateSchema, normalizeSchema, SCHEMA_FORMAT } from '../schema.js';

// Logging helper
const log = {
    divider: () => console.log('\n' + '═'.repeat(60)),
    section: (title) => console.log(`\n${'─'.repeat(20)} ${title} ${'─'.repeat(20)}`),
    info: (msg) => console.log(`   ℹ️  ${msg}`),
    success: (msg) => console.log(`   ✅ ${msg}`),
    error: (msg) => console.log(`   ❌ ${msg}`),
    warn: (msg) => console.log(`   ⚠️  ${msg}`),
    data: (label, value) => console.log(`   📦 ${label}: ${typeof value === 'object' ? JSON.stringify(value).slice(0, 100) + '...' : value}`),
};

export async function handleGenerateSchema(req, res) {
    const startTime = Date.now();

    log.divider();
    console.log('📋 GENERATE SCHEMA API CALLED (Provider Agnostic)');
    log.divider();

    try {
        // ─────────────────── STEP 1: Extract Request Data ───────────────────
        log.section('Step 1: Extracting Request Data');

        const { requirement, componentType: providedType = 'Form' } = req.body;

        // Let the AI decide the final componentType based on the requirement,
        // but pass the providedType as a suggestion.
        const componentType = providedType;

        if (!requirement) {
            log.error('No requirement provided');
            return res.status(400).json({
                success: false,
                error: 'Missing requirement',
                message: 'Please provide a natural language requirement',
            });
        }

        log.info(`Requirement: "${requirement.slice(0, 80)}${requirement.length > 80 ? '...' : ''}"`);
        log.info(`Component type: ${componentType} (Detected from: ${providedType})`);
        log.success('Request validated');

        // ─────────────────── STEP 2: Initialize Orchestrator ───────────────────
        log.section('Step 2: Initializing Agent Orchestrator');
        const orchestrator = new AgentOrchestrator();
        log.success('Orchestrator initialized');

        // ─────────────────── STEP 3: Build Schema Prompt ───────────────────
        log.section('Step 3: Building AI Prompt');

        const prompt = SCHEMA_GENERATION_PROMPT.build({
            requirement,
            componentType,
            schemaFormat: JSON.stringify(SCHEMA_FORMAT, null, 2)
        });
        log.success('Prompt prepared');

        // ─────────────────── STEP 4: Call AI via Orchestrator ───────────────────
        log.section('Step 4: Calling AI');
        log.info('Running requirement through orchestrator...');

        const result = await orchestrator.run({
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.1 // Low temperature for consistent JSON output
        });

        log.success('AI response received');
        log.info(`Response length: ${result.content.length} characters using ${result.model}`);

        // ─────────────────── STEP 5: Parse JSON Response ───────────────────
        log.section('Step 5: Parsing AI Response');

        let schema;
        try {
            // Extract JSON from potential markdown code blocks
            let jsonText = result.content;
            const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)```/);
            if (jsonMatch) {
                jsonText = jsonMatch[1];
            }

            schema = JSON.parse(jsonText.trim());
            log.success('JSON parsed successfully');
        } catch (parseError) {
            log.error('Failed to parse AI response as JSON');
            return res.status(422).json({
                success: false,
                error: 'Invalid JSON response',
                message: 'AI did not return valid JSON',
                rawResponse: result.content.slice(0, 500),
            });
        }

        // ─────────────────── STEP 6: Validate & Normalize Schema ───────────────────
        log.section('Step 6: Validating & Normalizing Schema');

        const validation = validateSchema(schema);
        if (!validation.valid) {
            log.warn('Schema validation failed - attempting auto-fix/normalization');
        } else {
            log.success('Schema passed validation');
        }

        const normalizedSchema = normalizeSchema(schema);
        log.success('Schema normalized');

        // ─────────────────── STEP 7: Return Response ───────────────────
        log.section('Step 7: Sending Response to Client');

        const response = {
            success: true,
            data: {
                schema: normalizedSchema,
                requirement,
                componentType,
                model: result.model,
                timestamp: new Date().toISOString(),
            },
        };

        const duration = Date.now() - startTime;
        log.success(`Schema generated in ${duration}ms using ${result.model}`);
        log.divider();

        return res.json(response);

    } catch (error) {
        log.section('ERROR OCCURRED');
        log.error(`Error message: ${error.message}`);

        const duration = Date.now() - startTime;
        log.error(`Failed after ${duration}ms`);
        log.divider();

        return res.status(500).json({
            success: false,
            error: 'Schema generation failed',
            message: error.message,
        });
    }
}
