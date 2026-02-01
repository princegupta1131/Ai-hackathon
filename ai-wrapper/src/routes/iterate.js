/**
 * Iterate Route Handler
 * Fixes ESLint, Jest, or TypeScript errors in code using AI
 */

import { AgentOrchestrator } from '../core/agent/AgentOrchestrator.js';
import { ITERATION_PROMPT } from '../prompts.js';
import { parseESLintErrors, parseJestErrors, parseTypeScriptErrors } from '../iteration-agent.js';

// Logging helper
const log = {
    divider: () => console.log('\n' + '═'.repeat(60)),
    section: (title) => console.log(`\n${'─'.repeat(20)} ${title} ${'─'.repeat(20)}`),
    info: (msg) => console.log(`   ℹ️  ${msg}`),
    success: (msg) => console.log(`   ✅ ${msg}`),
    error: (msg) => console.log(`   ❌ ${msg}`),
    warn: (msg) => console.log(`   ⚠️  ${msg}`),
    fix: (line, desc) => console.log(`   🔧 Line ${line}: ${desc}`),
};

/**
 * Parse errors based on type
 */
function parseErrors(errors, errorType) {
    if (Array.isArray(errors) && errors.length > 0) {
        if (typeof errors[0] === 'string') {
            // If it's a raw error string, parse based on type
            const rawOutput = errors.join('\n');
            switch (errorType) {
                case 'eslint':
                    return parseESLintErrors(rawOutput);
                case 'jest':
                    return parseJestErrors(rawOutput);
                case 'typescript':
                    return parseTypeScriptErrors(rawOutput);
                default:
                    return errors;
            }
        }
        return errors; // Already parsed objects
    }
    return [];
}

export async function handleIterate(req, res) {
    const startTime = Date.now();

    log.divider();
    console.log('🔄 ITERATION AGENT API CALLED (Provider Agnostic)');
    log.divider();

    try {
        // ─────────────────── STEP 1: Extract Request Data ───────────────────
        log.section('Step 1: Extracting Request Data');

        const { code, errors, errorType = 'eslint', context = {} } = req.body;

        if (!code) {
            log.error('No code provided');
            return res.status(400).json({
                success: false,
                error: 'Missing code',
                message: 'Please provide code to fix',
            });
        }

        if (!errors || errors.length === 0) {
            log.warn('No errors provided - returning original code');
            return res.json({
                success: true,
                data: {
                    originalCode: code,
                    fixedCode: code,
                    changes: [],
                    message: 'No errors to fix',
                },
            });
        }

        log.info(`Code length: ${code.length} characters`);
        log.info(`Error type: ${errorType.toUpperCase()}`);
        log.info(`Errors to fix: ${errors.length}`);
        log.success('Request validated');

        // ─────────────────── STEP 2: Parse Errors ───────────────────
        log.section('Step 2: Parsing Error Messages');

        const parsedErrors = parseErrors(errors, errorType);
        log.info(`Parsed ${parsedErrors.length || errors.length} actionable errors`);

        const errorsToShow = parsedErrors.length > 0 ? parsedErrors : errors;

        // ─────────────────── STEP 3: Initialize Orchestrator ───────────────────
        log.section('Step 3: Initializing Agent Orchestrator');
        const orchestrator = new AgentOrchestrator();
        log.success('Orchestrator ready');

        // ─────────────────── STEP 4: Build Fix Prompt ───────────────────
        log.section('Step 4: Building AI Prompt');

        const prompt = ITERATION_PROMPT.build({
            code,
            errors: errorsToShow,
            errorType,
            context
        });
        log.success('Prompt constructed');

        // ─────────────────── STEP 5: Call AI via Orchestrator ───────────────────
        log.section('Step 5: Calling AI for Fix');
        log.info('AI is analyzing code and errors...');

        const result = await orchestrator.run({
            messages: [{ role: 'user', content: prompt }]
        });

        log.success('AI response received');

        // ─────────────────── STEP 6: Extract Fixed Code ───────────────────
        log.section('Step 6: Extracting Fixed Code');

        let fixedCode = result.content;

        // Extract code from markdown blocks if present
        const codeMatch = fixedCode.match(/```(?:typescript|javascript|tsx|jsx)?\s*([\s\S]*?)```/);
        if (codeMatch) {
            fixedCode = codeMatch[1].trim();
        }

        log.success(`Fixed code extracted: ${fixedCode.length} characters`);

        // ─────────────────── STEP 7: Calculate Changes ───────────────────
        log.section('Step 7: Calculating Changes');

        const originalLines = code.split('\n');
        const fixedLines = fixedCode.split('\n');
        const changes = [];

        const maxLines = Math.max(originalLines.length, fixedLines.length);
        for (let i = 0; i < maxLines; i++) {
            if (originalLines[i] !== fixedLines[i]) {
                changes.push({
                    line: i + 1,
                    original: originalLines[i] || '(removed)',
                    fixed: fixedLines[i] || '(removed)',
                });
            }
        }

        log.info(`Found ${changes.length} changed lines`);

        // ─────────────────── STEP 8: Return Response ───────────────────
        log.section('Step 8: Sending Response to Client');

        const response = {
            success: true,
            data: {
                originalCode: code,
                fixedCode,
                changes,
                errorType,
                errorsFixed: errorsToShow.length,
                model: result.model,
                timestamp: new Date().toISOString(),
            },
        };

        const duration = Date.now() - startTime;
        log.success(`Iteration completed in ${duration}ms using ${result.model}`);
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
            error: 'Iteration failed',
            message: error.message,
        });
    }
}
