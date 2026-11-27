# VT-Query

**VT-Query** is a full-stack Natural Language to SQL & Live Analytics Engine built with **FastAPI**, **Vanna 2.0 (SSE)**, **local Ollama**, **Next.js 16**, **Tailwind CSS**, and **shadcn / 21st.dev UI** components.

## Features

- **Natural Language to SQL**: Ask questions in plain English against a pre-seeded SQLite database (`customers`, `products`, `orders`).
- **Live SSE Streaming**: Real-time streaming of agent activity steps, natural-language summaries, SQL queries, tabular results, and Plotly visualizations over `POST /api/vanna/v2/chat_sse`.
- **Interactive SQL Workspace**:
  - Collapsible database schema sidebar (`customers`, `products`, `orders`) with one-click table previews and session question history.
  - Unified prompt composer (`Enter` to run, `Shift+Enter` for newline, `Stop` to abort in-flight streams).
  - Sortable and paginated query results table (`@tanstack/react-table`), syntax-highlighted SQL viewer with Copy & Download (`query.sql`), and dark-themed Plotly charts.
- **100% Local Inference**: Runs locally via Ollama (`qwen2.5-coder:3b`) using an OpenAI-compatible endpoint.

## Architecture

- **Backend (`my_backend/`)**: FastAPI server (`VT-Query API`) wrapping Vanna 2.0 `Agent`, `ToolRegistry`, `SqliteRunner`, `RunSqlTool`, `VisualizeDataTool`, `ChatHandler`, and `OllamaToolFallbackLlmService`.
- **Frontend (`my_frontend/`)**: Next.js 16 (App Router, Turbopack) + React 19 + Tailwind CSS v4 + Geist / Geist Mono fonts + custom `useVTQueryStream` SSE hook.
- **Core Framework (`src/vanna/`)**: Vanna 2.0.2 agent, tool, and server modules.

## Folder Structure

```text
vanna-main/
├── my_backend/
│   ├── main.py          # FastAPI app, Ollama LLM service, SQLite tools, SSE routes
│   ├── seed_db.py       # Seeds sample.db (customers, products, orders)
│   └── sample.db        # Pre-seeded SQLite database
├── my_frontend/
│   ├── app/             # Next.js App Router (layout.tsx, globals.css, page.tsx)
│   ├── components/      # PlotlyChart, QueryResultTable, AgentActivity, PromptInput, CodeBlock
│   └── hooks/           # useVTQueryStream.ts (SSE client & state)
├── src/vanna/           # Vanna 2.0.2 core framework
└── .env                 # Local environment config (gitignored)
```

## Local Setup

### 1. Prerequisites
- Python 3.12+
- Node.js 20+
- [Ollama](https://ollama.com/) installed locally with `qwen2.5-coder:3b` (or `qwen2.5-coder:7b`):
  ```powershell
  ollama pull qwen2.5-coder:3b
  ```

### 2. Backend Setup
Create a `.env` file at the repository root:
```env
OPENAI_BASE_URL=http://localhost:11434/v1
OPENAI_API_KEY=ollama
LLM_MODEL=qwen2.5-coder:3b
```

Install dependencies and start FastAPI:
```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -e ".[fastapi,openai]" uvicorn python-dotenv
.venv\Scripts\python.exe my_backend\seed_db.py
.venv\Scripts\uvicorn.exe my_backend.main:app --reload --port 8000
```

### 3. Frontend Setup
```powershell
cd my_frontend
npm install
npm run dev
```

Open **http://localhost:3000** (or **http://127.0.0.1:3000**) in your browser.
