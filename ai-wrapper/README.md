# SPAN AI Wrapper Service

A production-ready, provider-agnostic AI interface for Project SPAN. This service acts as a unified gateway to multiple LLM providers (Gemini, OpenAI, Claude), providing a consistent API for the frontend.

## 🏗️ Architecture

The service follows a clean architecture pattern to decouple business logic from specific AI SDKs:

- **Core Orchestrator**: Manages provider selection, retries, and error normalization.
- **Provider Adapters**: Standardized implementations for each LLM provider.
- **Agentic Development Kit (ADK)**: Autonomous agent capabilities built on top of the provider-agnostic core.

### Supported Providers
- **Google Gemini**: Using `@google/generative-ai`
- **OpenAI**: Using standardized Fetch API
- **Anthropic Claude**: Using standardized Fetch API

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- API Keys for your chosen provider(s)

### Installation
1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Setup environment variables:
   ```bash
   cp .env.example .env
   ```
4. Update `.env` with your API keys and preferred provider.

### Running the Service
```bash
npm run dev
```
The server will start on `http://localhost:4000` (or your configured `PORT`).

## ⚙️ Configuration

Control the behavior of the service via `.env`:

| Variable | Description | Default |
| :--- | :--- | :--- |
| `AI_PROVIDER` | Active provider (`gemini`, `openai`, `claude`) | `gemini` |
| `GEMINI_API_KEY` | Your Google Gemini API Key | - |
| `OPENAI_API_KEY` | Your OpenAI API Key | - |
| `CLAUDE_API_KEY` | Your Anthropic API Key | - |

Model names can also be customized (e.g., `OPENAI_MODEL=gpt-4o`).

## 🛠️ API Endpoints

### Core Features
- `POST /api/chat`: Multi-modal chat interface.
- `POST /api/generate-schema`: Natural language to JSON schema.
- `POST /api/generate-code`: Schema to framework-specific code.
- `POST /api/iterate`: Self-healing code iteration.
- `POST /api/figma`: Figma design to schema conversion.

### Agentic Features (ADK)
- `POST /api/agent/execute`: Run autonomous tasks with planning.
- `POST /api/agent/chat`: Conversational agent interface.
- `GET  /api/agent/status`: Monitor agent memory and state.

## 🧱 Extending

To add a new provider:
1. Implement the `LLMProvider` interface in `src/providers/`.
2. Register the new provider in `src/core/llm/ProviderFactory.js`.
3. Add configuration mappings in `src/config/ai.config.js`.

---
*Part of Project SPAN - Building the future of AI-driven development.*
