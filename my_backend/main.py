"""FastAPI backend for Vanna 2.0.2 connected to Ollama and SQLite."""

import json
import os
import re
import uuid
from pathlib import Path
from typing import Any, AsyncGenerator, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from vanna import Agent, DefaultSystemPromptBuilder, ToolRegistry
from vanna.core.llm import LlmRequest, LlmStreamChunk
from vanna.core.tool import ToolCall
from vanna.core.user import RequestContext, User, UserResolver
from vanna.integrations.local.agent_memory import DemoAgentMemory
from vanna.integrations.openai import OpenAILlmService
from vanna.integrations.sqlite import SqliteRunner
from vanna.servers.base import ChatHandler
from vanna.servers.fastapi.routes import register_chat_routes
from vanna.tools import RunSqlTool, VisualizeDataTool

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")

SYSTEM_PROMPT = """You are VT-Query, an AI SQL & Data Analyst built by Vaibhav Thawari, connected to a SQLite database with the following tables:

1. customers (id INTEGER PRIMARY KEY, name TEXT, email TEXT, city TEXT, country TEXT, created_at TEXT)
2. products (id INTEGER PRIMARY KEY, name TEXT, category TEXT, price REAL, stock INTEGER)
3. orders (id INTEGER PRIMARY KEY, customer_id INTEGER, product_id INTEGER, quantity INTEGER, total_amount REAL, status TEXT, order_date TEXT)

If the user sends a greeting or general question (such as "hi", "hello", or "who are you?"), respond conversationally as VT-Query (an AI SQL & Data Analyst built by Vaibhav Thawari), briefly mention the available tables (customers, products, orders), and do NOT run a SQL query unless data is requested.

When data or analysis is requested, use the `run_sql` tool to query the database and answer accurately.
When a chart or visualization is helpful or requested, call `visualize_data` on the CSV filename returned by `run_sql`.
After receiving tool results, provide a concise natural-language summary of the findings without mentioning internal `query_results_*.csv` filenames."""


def _parse_text_tool_calls(text: str) -> Optional[List[ToolCall]]:
    """Extract JSON tool call objects when local Ollama models emit them as text."""
    stripped = text.strip()
    fence_match = re.match(r"^```(?:json)?\s*([\s\S]*?)\s*```$", stripped, re.IGNORECASE)
    if fence_match:
        stripped = fence_match.group(1).strip()

    if not (stripped.startswith("{") or stripped.startswith("[")):
        return None

    # Fix occasional unquoted tool names emitted by small local models (e.g., "name": run_sql)
    stripped = re.sub(
        r'("name"\s*:\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*[,}])',
        r'\1"\2"\3',
        stripped,
    )

    decoder = json.JSONDecoder()
    items: List[Any] = []
    idx = 0
    length = len(stripped)
    while idx < length:
        while idx < length and stripped[idx].isspace():
            idx += 1
        if idx >= length:
            break
        try:
            obj, next_idx = decoder.raw_decode(stripped, idx)
        except json.JSONDecodeError:
            break
        if isinstance(obj, list):
            items.extend(obj)
        else:
            items.append(obj)
        idx = next_idx

    if not items:
        return None
    tool_calls: List[ToolCall] = []
    for item in items:
        if not isinstance(item, dict) or "name" not in item:
            continue
        raw_args = item.get("arguments", {})
        if isinstance(raw_args, str):
            try:
                raw_args = json.loads(raw_args)
            except json.JSONDecodeError:
                raw_args = {"_raw": raw_args}
        if not isinstance(raw_args, dict):
            raw_args = {}
        tool_calls.append(
            ToolCall(
                id=f"call_{uuid.uuid4().hex[:12]}",
                name=str(item["name"]),
                arguments=raw_args,
            )
        )
    return tool_calls or None


class OllamaToolFallbackLlmService(OpenAILlmService):
    """OpenAILlmService that also converts JSON text tool calls from local Ollama models."""

    async def stream_request(
        self, request: LlmRequest
    ) -> AsyncGenerator[LlmStreamChunk, None]:
        buffer = ""
        buffering_json: Optional[bool] = None
        emitted_tool_calls = False

        async for chunk in super().stream_request(request):
            if chunk.tool_calls:
                emitted_tool_calls = True
                yield chunk
                continue

            if chunk.content:
                if buffering_json is None:
                    candidate = (buffer + chunk.content).lstrip()
                    if not candidate:
                        buffer += chunk.content
                        continue
                    buffering_json = candidate.startswith("{") or candidate.startswith("`") or candidate.startswith("[")

                if buffering_json:
                    buffer += chunk.content
                else:
                    yield chunk
                continue

            if chunk.finish_reason and not emitted_tool_calls and buffering_json and buffer.strip():
                parsed_calls = _parse_text_tool_calls(buffer)
                if parsed_calls:
                    yield LlmStreamChunk(tool_calls=parsed_calls, finish_reason="tool_calls")
                    return
                yield LlmStreamChunk(content=buffer)
                yield LlmStreamChunk(finish_reason=chunk.finish_reason)
                return

            yield chunk


class DevUserResolver(UserResolver):
    """Development user resolver granting admin and user group memberships."""

    async def resolve_user(self, request_context: RequestContext) -> User:
        return User(
            id="vaibhav-admin",
            username="vaibhav",
            email="vaibhav@vt-query.local",
            group_memberships=["admin", "user"],
        )


llm_service = OllamaToolFallbackLlmService(
    model=os.getenv("LLM_MODEL", "qwen2.5-coder:3b"),
    api_key=os.getenv("OPENAI_API_KEY", "ollama"),
    base_url=os.getenv("OPENAI_BASE_URL", "http://localhost:11434/v1"),
)

db_path = str(Path(__file__).resolve().parent / "sample.db")
sql_runner = SqliteRunner(database_path=db_path)

tool_registry = ToolRegistry()
tool_registry.register_local_tool(
    RunSqlTool(sql_runner=sql_runner),
    access_groups=["admin", "user"],
)
tool_registry.register_local_tool(
    VisualizeDataTool(),
    access_groups=["admin", "user"],
)

agent = Agent(
    llm_service=llm_service,
    tool_registry=tool_registry,
    user_resolver=DevUserResolver(),
    agent_memory=DemoAgentMemory(),
    system_prompt_builder=DefaultSystemPromptBuilder(base_prompt=SYSTEM_PROMPT),
)

app = FastAPI(
    title="VT-Query API",
    description="Natural Language to SQL & Analytics Engine",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root() -> Dict[str, str]:
    return {"app": "VT-Query API", "status": "online"}


register_chat_routes(app, ChatHandler(agent))
