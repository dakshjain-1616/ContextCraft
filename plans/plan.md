# ContextCraft: Context Engineering IDE

## Goal
Build "ContextCraft", a canvas-based interactive workbench for assembling, compressing, testing, and versioning LLM context windows where every piece of context is a draggable, measurable block.

## Research Summary
- **Model IDs (OpenRouter)**: 
    - Gemma 4: `google/gemma-4-31b-it`
    - Qwen 3: `qwen/qwen3.6-plus`
    - DeepSeek V4 Flash: `deepseek/deepseek-v4-flash`
    - Mistral Small 4: `mistralai/mistral-small-2403`
    - GPT-5: `openai/gpt-5`
    - Claude 3.5 Sonnet: `anthropic/claude-3.5-sonnet`
- **Tokenization**: `tiktoken` with `cl100k_base` is standard for GPT-4/5 and compatible with many modern LLMs.
- **Compression**: Gemma 4 E2B via Ollama will be used for iterative compression with similarity checks via `sentence-transformers` (`all-MiniLM-L6-v2`).
- **Frontend**: React + `react-beautiful-dnd` for the canvas, `lucide-react` for icons, and `recharts` for visualization.

## Approach
- **Backend**: FastAPI with modular services for compression, tokenization, testing (Ollama/OpenRouter), coverage, and versioning (SQLite).
- **Frontend**: React SPA with a drag-and-drop canvas. State managed via custom hooks (`useCanvas`, `useTokenCount`).
- **Data Model**: Pydantic models for `Block` and `Canvas` to ensure structured data flow between FE and BE.
- **Integration**: The app will be packaged as a CLI tool (`contextcraft serve`) and deployable to HF Spaces.

## Subtasks
1. **Initialize Project Structure**: Create directory layout for `server/` and `frontend/`. Write `pyproject.toml` and `package.json`. (verify: `ls -R` shows correct structure)
2. **Backend - Data Models & Database**: Implement Pydantic models in `models.py` and SQLite CRUD in `versions.py`. (verify: `pytest` or script check for DB operations)
3. **Backend - Tokenizer & Coverage**: Implement `tokenizer.py` (tiktoken) and `coverage.py` (sentence-transformers). (verify: POST `/api/tokenize` returns correct counts)
4. **Backend - Compression Service**: Implement `compress.py` using Ollama and similarity scoring. (verify: POST `/api/compress` reduces text while maintaining >0.85 similarity)
5. **Backend - Test & Export Services**: Implement `tester.py` (streaming responses) and `export.py` (code generation). (verify: POST `/api/test` streams from OpenRouter/Ollama)
6. **Backend - FastAPI Main**: Assemble all services into `main.py` with CORS and static file serving. (verify: Swagger UI `/docs` is accessible)
7. **Frontend - Core Canvas**: Set up Vite + React + Tailwind. Implement `Canvas.jsx` and `Block.jsx` with `react-beautiful-dnd`. (verify: blocks are draggable and reorderable)
8. **Frontend - Editors & Panels**: Implement `BlockEditor.jsx` (CodeMirror), `CompressionPanel.jsx`, and `TestPanel.jsx`. (verify: live token updates and streaming test output)
9. **Frontend - Library & Budget**: Build `BlockLibrary.jsx` with starter blocks and `TokenBudgetBar.jsx`. (verify: dragging from library adds to canvas)
10. **CLI & Packaging**: Implement `cli.py` using `click`. Configure `pyproject.toml` entry points. (verify: `contextcraft serve` starts the app)
11. **Final Integration & README**: Build frontend for production, verify end-to-end flow, and write comprehensive `README.md`. (verify: app runs from single command)

## Deliverables
| File Path | Description |
|-----------|-------------|
| `/root/may4_all/projects/contextcraft/server/main.py` | FastAPI Entry Point |
| `/root/may4_all/projects/contextcraft/server/models.py` | Pydantic Data Models |
| `/root/may4_all/projects/contextcraft/frontend/src/App.jsx` | React Root Component |
| `/root/may4_all/projects/contextcraft/pyproject.toml` | Project Configuration |
| `/root/may4_all/projects/contextcraft/README.md` | Documentation |

## Evaluation Criteria
- Canvas allows drag-and-drop reordering of blocks.
- Token counts update within 300ms of editing.
- Compression successfully reduces tokens while maintaining semantic coherence.
- Test endpoint streams responses from external providers.
- Export generates valid Python code for OpenAI/Anthropic/LangChain.

## Notes
- Requires a local Ollama instance for compression and local testing.
- OpenRouter API key needed for cloud model testing.
- GPU not strictly required but `sentence-transformers` will be faster with one.
