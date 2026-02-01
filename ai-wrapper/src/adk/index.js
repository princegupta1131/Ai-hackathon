/**
 * SPAN Agentic Development Kit (ADK)
 * 
 * Core architecture for autonomous AI agents with:
 * - Agents: Core worker units with reasoning and delegation
 * - Tools: External function registry
 * - Planner: Task decomposition and orchestration
 * - Memory: Persistent state management
 */

import { AgentOrchestrator as GlobalOrchestrator } from '../core/agent/AgentOrchestrator.js';

// ═══════════════════════════════════════════════════════════════════════════
// MEMORY MANAGER - Persistent State Management
// ═══════════════════════════════════════════════════════════════════════════

class MemoryManager {
    constructor() {
        this.shortTermMemory = new Map();  // Current session context
        this.longTermMemory = new Map();   // Persisted across sessions
        this.conversationHistory = [];      // Chat history
        this.executionHistory = [];         // Task execution log
    }

    // Store in short-term memory
    remember(key, value) {
        this.shortTermMemory.set(key, {
            value,
            timestamp: Date.now(),
        });
    }

    // Retrieve from memory
    recall(key) {
        return this.shortTermMemory.get(key)?.value || this.longTermMemory.get(key)?.value;
    }

    // Persist to long-term memory
    persist(key, value) {
        this.longTermMemory.set(key, {
            value,
            timestamp: Date.now(),
        });
    }

    // Add to conversation history
    addMessage(role, content) {
        this.conversationHistory.push({
            role: role === 'model' ? 'assistant' : role,
            content,
            timestamp: Date.now(),
        });
    }

    // Get conversation history in generic format
    getHistory() {
        return this.conversationHistory.map(msg => ({
            role: msg.role,
            content: msg.content,
        }));
    }

    // Log task execution
    logExecution(task) {
        this.executionHistory.push({
            ...task,
            timestamp: Date.now(),
        });
    }

    // Get execution summary
    getExecutionSummary() {
        return {
            totalTasks: this.executionHistory.length,
            successful: this.executionHistory.filter(t => t.success).length,
            failed: this.executionHistory.filter(t => !t.success).length,
            history: this.executionHistory.slice(-10), // Last 10 executions
        };
    }

    // Clear session memory
    clearSession() {
        this.shortTermMemory.clear();
        this.conversationHistory = [];
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// TOOL REGISTRY - External Function Management
// ═══════════════════════════════════════════════════════════════════════════

class ToolRegistry {
    constructor() {
        this.tools = new Map();
    }

    // Register a new tool
    register(name, config) {
        this.tools.set(name, {
            name,
            description: config.description,
            parameters: config.parameters || {},
            execute: config.execute,
            category: config.category || 'general',
        });
        console.log(`   🔧 Registered tool: ${name}`);
    }

    // Get tool by name
    getTool(name) {
        return this.tools.get(name);
    }

    // Execute a tool
    async executeTool(name, params) {
        const tool = this.tools.get(name);
        if (!tool) {
            throw new Error(`Tool not found: ${name}`);
        }
        console.log(`   ⚡ Executing tool: ${name}`);
        return await tool.execute(params);
    }

    // Get all tool definitions for AI
    getToolDefinitions() {
        const definitions = [];
        for (const [name, tool] of this.tools) {
            definitions.push({
                name,
                description: tool.description,
                parameters: tool.parameters,
                category: tool.category,
            });
        }
        return definitions;
    }

    // Get tool list as string for prompts
    getToolsPrompt() {
        let prompt = 'Available Tools:\n';
        for (const [name, tool] of this.tools) {
            prompt += `- ${name}: ${tool.description}\n`;
            if (Object.keys(tool.parameters).length > 0) {
                prompt += `  Parameters: ${JSON.stringify(tool.parameters)}\n`;
            }
        }
        return prompt;
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// PLANNER - Task Decomposition & Orchestration
// ═══════════════════════════════════════════════════════════════════════════

class Planner {
    constructor(orchestrator) {
        this.orchestrator = orchestrator;
    }

    // Break down a high-level goal into steps
    async createPlan(goal, context = {}) {
        console.log(`\n   📋 Creating plan for: "${goal.slice(0, 50)}..."`);

        const prompt = `You are a task planner. Break down the following goal into a sequence of actionable steps.

GOAL: ${goal}

CONTEXT: ${JSON.stringify(context)}

OUTPUT FORMAT (JSON):
{
  "goal": "original goal",
  "steps": [
    {
      "id": 1,
      "action": "action description",
      "tool": "tool_name or null",
      "inputs": {},
      "dependsOn": []
    }
  ],
  "estimatedDuration": "time estimate"
}

Provide ONLY valid JSON inside a code block.`;

        const result = await this.orchestrator.run({
            messages: [{ role: 'user', content: prompt }]
        });

        try {
            let jsonText = result.content;
            const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)```/);
            jsonText = jsonMatch ? jsonMatch[1] : jsonText;
            return JSON.parse(jsonText.trim());
        } catch (error) {
            return {
                goal,
                steps: [{
                    id: 1,
                    action: goal,
                    tool: null,
                    inputs: {},
                    dependsOn: [],
                }],
                estimatedDuration: 'unknown',
            };
        }
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// AGENT - Core Worker Unit
// ═══════════════════════════════════════════════════════════════════════════

class Agent {
    constructor(config = {}) {
        this.name = config.name || 'SPANAgent';
        this.role = config.role || 'general';
        this.orchestrator = new GlobalOrchestrator();
        this.memory = new MemoryManager();
        this.tools = new ToolRegistry();
        this.planner = new Planner(this.orchestrator);
        this.systemPrompt = config.systemPrompt || this.getDefaultSystemPrompt();

        console.log(`\n   🤖 Agent "${this.name}" initialized (Provider Agnostic)`);
    }

    getDefaultSystemPrompt() {
        return `You are ${this.name}, an intelligent AI agent specialized in ${this.role}.

Your capabilities:
1. Reasoning: Analyze problems step by step
2. Planning: Break complex tasks into manageable steps
3. Tool Use: Use available tools when needed
4. Memory: Remember context from our conversation

IMPORTANT RULES:
- Be concise and helpful
- Specify tool parameters clearly
- Explain your reasoning briefly`;
    }

    // Register a tool with this agent
    registerTool(name, config) {
        this.tools.register(name, config);
    }

    // Think and reason about a problem
    async think(input, context = {}) {
        console.log(`\n   🧠 Agent thinking about: "${input.slice(0, 50)}..."`);

        const toolsPrompt = this.tools.getToolDefinitions().length > 0
            ? `\n\n${this.tools.getToolsPrompt()}`
            : '';

        const augmentedPrompt = `${this.systemPrompt}${toolsPrompt}`;

        const result = await this.orchestrator.run({
            messages: [
                { role: 'system', content: augmentedPrompt },
                ...this.memory.getHistory(),
                { role: 'user', content: input }
            ]
        });

        // Update memory
        this.memory.addMessage('user', input);
        this.memory.addMessage('assistant', result.content);

        return {
            thought: result.content,
            tokens: result.usage?.totalTokens,
        };
    }

    // Execute a task with planning
    async execute(task, options = {}) {
        console.log(`\n   ⚡ Agent executing task: "${task.slice(0, 50)}..."`);
        const startTime = Date.now();

        try {
            let plan = null;
            if (options.usePlanner !== false) {
                plan = await this.planner.createPlan(task, options.context);
                console.log(`   📋 Plan created with ${plan.steps?.length || 0} steps`);
            }

            let result;
            if (plan && plan.steps?.length > 1) {
                result = await this.executePlan(plan);
            } else {
                result = await this.think(task, options.context);
            }

            this.memory.logExecution({
                task,
                success: true,
                duration: Date.now() - startTime,
                result: result.thought || result,
            });

            return {
                success: true,
                result,
                plan,
                duration: Date.now() - startTime,
            };

        } catch (error) {
            this.memory.logExecution({
                task,
                success: false,
                duration: Date.now() - startTime,
                error: error.message,
            });

            return {
                success: false,
                error: error.message,
                duration: Date.now() - startTime,
            };
        }
    }

    // Execute a multi-step plan
    async executePlan(plan) {
        const completedSteps = [];
        const results = [];

        for (const step of plan.steps) {
            console.log(`   ➡️  Step ${step.id}: ${step.action.slice(0, 40)}...`);

            let stepResult;
            if (step.tool && this.tools.getTool(step.tool)) {
                stepResult = await this.tools.executeTool(step.tool, step.inputs);
            } else {
                stepResult = await this.think(step.action, { previousResults: results });
            }

            results.push({ stepId: step.id, action: step.action, result: stepResult });
            completedSteps.push(step.id);
            this.memory.remember(`step_${step.id}_result`, stepResult);
        }

        return {
            planCompleted: true,
            steps: results,
            summary: `Completed ${completedSteps.length} steps`,
        };
    }

    // Delegate to another agent
    async delegate(otherAgent, task) {
        return await otherAgent.execute(task);
    }

    // Get agent status
    getStatus() {
        return {
            name: this.name,
            role: this.role,
            memory: this.memory.getExecutionSummary(),
            tools: this.tools.getToolDefinitions(),
        };
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// MULTI-AGENT COORDINATOR - Multi-Agent Coordination
// ═══════════════════════════════════════════════════════════════════════════

class MultiAgentCoordinator {
    constructor() {
        this.agents = new Map();
        this.defaultAgent = null;
    }

    createAgent(name, config = {}) {
        const agent = new Agent({ name, ...config });
        this.agents.set(name, agent);
        if (!this.defaultAgent) this.defaultAgent = agent;
        return agent;
    }

    getAgent(name) {
        return this.agents.get(name);
    }

    async routeTask(task, context = {}) {
        const agent = context.agentName ? this.agents.get(context.agentName) : this.defaultAgent;
        if (!agent) throw new Error('No agent available');
        return await agent.execute(task, context);
    }

    getAllStatuses() {
        const statuses = {};
        for (const [name, agent] of this.agents) {
            statuses[name] = agent.getStatus();
        }
        return statuses;
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// PRE-BUILT TOOLS
// ═══════════════════════════════════════════════════════════════════════════

const builtInTools = {
    generateSchema: {
        description: 'Generate a JSON schema from natural language requirements',
        parameters: { requirement: 'string', componentType: 'string' },
        category: 'generation',
        execute: async (params) => ({ tool: 'generateSchema', params, status: 'mocked' }),
    },
    generateCode: {
        description: 'Generate code from a schema',
        parameters: { schema: 'object', framework: 'string' },
        category: 'generation',
        execute: async (params) => ({ tool: 'generateCode', params, status: 'mocked' }),
    }
};

// ═══════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

export {
    Agent,
    MultiAgentCoordinator,
    MemoryManager,
    ToolRegistry,
    Planner,
    builtInTools,
};

export const coordinator = new MultiAgentCoordinator();

let _spanAgent = null;

export function getSpanAgent() {
    if (!_spanAgent) {
        _spanAgent = coordinator.createAgent('SPAN', {
            role: 'code generation and development assistance',
            systemPrompt: `You are SPAN, an advanced AI agent specialized in code generation.`,
        });

        Object.entries(builtInTools).forEach(([name, config]) => {
            _spanAgent.registerTool(name, config);
        });
    }
    return _spanAgent;
}

export const spanAgent = {
    get instance() { return getSpanAgent(); },
    execute: (...args) => getSpanAgent().execute(...args),
    think: (...args) => getSpanAgent().think(...args),
    getStatus: () => getSpanAgent().getStatus(),
    get memory() { return getSpanAgent().memory; },
    get name() { return getSpanAgent().name; },
};
