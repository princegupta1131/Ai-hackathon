/**
 * Figma Route Handler
 * Converts Figma screenshots to component schemas using AI vision
 */

import { AgentOrchestrator } from '../core/agent/AgentOrchestrator.js';
import { FIGMA_TO_SCHEMA_PROMPT } from '../prompts.js';
import { validateSchema, normalizeSchema, SCHEMA_FORMAT } from '../schema.js';
import sharp from 'sharp';

// Logging helper
const log = {
    divider: () => console.log('\n' + '═'.repeat(60)),
    section: (title) => console.log(`\n${'─'.repeat(20)} ${title} ${'─'.repeat(20)}`),
    info: (msg) => console.log(`   ℹ️  ${msg}`),
    success: (msg) => console.log(`   ✅ ${msg}`),
    error: (msg) => console.log(`   ❌ ${msg}`),
    warn: (msg) => console.log(`   ⚠️  ${msg}`),
    image: (name, size) => console.log(`   🖼️  Image: ${name} (${(size / 1024).toFixed(1)} KB)`),
};

export async function handleFigma(req, res) {
    const startTime = Date.now();

    log.divider();
    console.log('🎨 FIGMA TO SCHEMA API CALLED (Provider Agnostic)');
    log.divider();

    try {
        // ─────────────────── STEP 1: Validate Upload ───────────────────
        log.section('Step 1: Validating Image Upload');

        if (!req.file) {
            log.error('No image file uploaded');
            return res.status(400).json({
                success: false,
                error: 'Missing image',
                message: 'Please upload a Figma screenshot',
            });
        }

        const { originalname, mimetype, size, buffer } = req.file;
        const componentType = req.body.componentType || 'Form';

        log.image(originalname, size);
        log.info(`MIME type: ${mimetype}`);
        log.info(`Component type: ${componentType}`);

        // Validate file type
        const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
        if (!allowedTypes.includes(mimetype)) {
            log.error(`Invalid file type: ${mimetype}`);
            return res.status(400).json({
                success: false,
                error: 'Invalid file type',
                message: 'Only PNG, JPEG, and WebP images are allowed',
            });
        }

        log.success('Image validated');

        // ─────────────────── STEP 2: Optimize Image ───────────────────
        log.section('Step 2: Optimizing Image');

        const optimizedBuffer = await sharp(buffer)
            .resize(1024, 1024, { fit: 'inside', withoutEnlargement: true })
            .jpeg({ quality: 85 })
            .toBuffer();

        log.info(`Optimized size: ${(optimizedBuffer.length / 1024).toFixed(1)} KB`);
        log.success('Image optimized');

        // ─────────────────── STEP 3: Initialize Orchestrator ───────────────────
        log.section('Step 3: Initializing Agent Orchestrator');
        const orchestrator = new AgentOrchestrator();
        log.success('Orchestrator ready');

        // ─────────────────── STEP 4: Build Prompt ───────────────────
        log.section('Step 4: Building AI Prompt');

        const prompt = FIGMA_TO_SCHEMA_PROMPT.build({
            componentType,
            schemaFormat: JSON.stringify(SCHEMA_FORMAT, null, 2)
        });
        log.success('Prompt prepared');

        // ─────────────────── STEP 5: Call API via Orchestrator ───────────────────
        log.section('Step 5: Calling AI');
        log.info('Analyzing image...');

        const result = await orchestrator.run({
            messages: [{ role: 'user', content: prompt }],
            attachments: [{
                mimeType: 'image/jpeg',
                data: optimizedBuffer.toString('base64')
            }],
            temperature: 0.1 // Low temperature for high precision schema extraction
        });

        log.success('AI analysis complete');

        // ─────────────────── STEP 6: Parse AI Response ───────────────────
        log.section('Step 6: Parsing AI Response');

        let schema;
        try {
            let jsonText = result.content;
            const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)```/);
            if (jsonMatch) {
                jsonText = jsonMatch[1];
            }

            schema = JSON.parse(jsonText.trim());
            log.success('JSON parsed successfully');
        } catch (parseError) {
            log.error('Failed to parse AI response into JSON');
            return res.status(422).json({
                success: false,
                error: 'Invalid AI response',
                message: 'Could not parse component structure from image',
                rawResponse: result.content.slice(0, 500),
            });
        }

        // ─────────────────── STEP 7: Validate & Normalize Schema ───────────────────
        log.section('Step 7: Validating & Normalizing Schema');

        const validation = validateSchema(schema);
        if (!validation.valid) {
            log.warn('Schema has validation issues, attempting normalization...');
        } else {
            log.success('Schema passed validation');
        }

        const normalizedSchema = normalizeSchema(schema);
        log.success('Schema normalized');

        // ─────────────────── STEP 8: Return Response ───────────────────
        log.section('Step 8: Sending Response to Client');

        const response = {
            success: true,
            data: {
                schema: normalizedSchema,
                sourceImage: originalname,
                componentType,
                model: result.model,
                timestamp: new Date().toISOString(),
            },
        };

        const duration = Date.now() - startTime;
        log.success(`Figma analysis completed in ${duration}ms using ${result.model}`);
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
            error: 'Figma analysis failed',
            message: error.message,
        });
    }
}
