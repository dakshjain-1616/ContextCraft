# ContextCraft

> Made Autonomously Using **NEO** — Your Autonomous AI Engineering Agent
> [https://heyneo.com](https://heyneo.com)

[![Install for VS Code](https://img.shields.io/badge/NEO-VS%20Code%20Extension-blue?logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=NeoResearchInc.heyneo)
[![Install for Cursor](https://img.shields.io/badge/NEO-Cursor%20Extension-purple?logo=cursor&logoColor=white)](https://marketplace.cursorapi.com/items/?itemName=NeoResearchInc.heyneo)

A canvas-based interactive workbench for assembling, compressing, testing, and versioning LLM context windows.

## Why We Built This

Context windows are the new bottleneck of LLM engineering. Prompts are stitched together from system messages, retrieved chunks, examples, and conversation history — and a single change anywhere can blow the token budget or silently degrade output quality. Most teams iterate on prompts in plain text files or notebooks, with no way to see what is taking up space, no way to compress without losing meaning, and no way to compare a previous version of a context window against a new one.

ContextCraft was built so context engineering can be **visual, measurable, and reversible**: lay every block out on a canvas, watch the token budget in real time, compress with semantic-coverage feedback, test the result against a real model, and version every state so you can roll back the moment quality drops.

## Features

- 🎨 **Visual Canvas**: Drag-and-drop interface for organizing prompt blocks
- 📊 **Token Budget Management**: Real-time token counting with visual progress bars
- 🗜️ **Smart Compression**: AI-powered compression using Ollama with semantic preservation
- 🧪 **LLM Testing**: Test your prompts with streaming responses from Ollama or OpenRouter
- 📈 **Coverage Analysis**: Semantic similarity scoring to ensure compressed content retains meaning
- 🗂️ **Version Control**: Save and restore canvas versions with SQLite backend
- 📤 **Multi-Format Export**: Export to OpenAI, Anthropic, LangChain, and JSON formats
- 📚 **Block Library**: Pre-built starter blocks for common use cases

## Quick Start

### Prerequisites

- Python 3.9+
- Node.js 18+
- Ollama (optional, for local compression and testing)
- OpenRouter API key (optional, for cloud LLM testing)

### Installation

```bash
# Clone the repository
git clone https://github.com/dakshjain-1616/ContextCraft.git
cd ContextCraft

# Install Python dependencies
pip install -e ".[dev]"

# Install frontend dependencies
cd frontend
npm install
cd ..

# Initialize the database
contextcraft init-db
```

### Running the Application

```bash
# Start the server and frontend
contextcraft serve

# Or start with custom options
contextcraft serve --host 0.0.0.0 --port 8000 --frontend-port 3000
```

The application will be available at:
- Frontend: http://localhost:5173
- API Docs: http://localhost:8000/docs

## Architecture

### System Architecture &amp; Data Flow

![ContextCraft Architecture](architecture.svg)

```
contextcraft/
├── server/                 # FastAPI backend
│   ├── main.py            # FastAPI app entry point
│   ├── models.py          # Pydantic data models
│   ├── tokenizer.py       # Token counting (tiktoken)
│   ├── coverage.py        # Semantic similarity analysis
│   ├── compress.py        # Ollama compression service
│   ├── tester.py          # LLM streaming test service
│   ├── export.py          # Export format generators
│   ├── versions.py        # SQLite version management
│   └── pricing.py         # OpenRouter pricing API
├── frontend/              # React + Vite frontend
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── hooks/         # Custom React hooks
│   │   └── App.jsx        # Main application
│   └── package.json
├── cli/                   # CLI entry point
│   └── main.py
└── pyproject.toml         # Python package config
```

## API Endpoints

### Token Management
- `POST /api/tokenize` - Count tokens for text or blocks
- `GET /api/pricing` - Get model pricing information

### Compression
- `POST /api/compress` - Compress text using Ollama
- `POST /api/coverage` - Analyze semantic coverage between original and compressed

### Testing
- `POST /api/test` - Stream LLM responses (Ollama or OpenRouter)

### Versioning
- `GET /api/versions` - List all versions
- `POST /api/versions` - Save a new version
- `GET /api/versions/{id}` - Get specific version
- `POST /api/versions/{id}/restore` - Restore a version
- `POST /api/versions/compare` - Compare two versions

### Export
- `POST /api/export` - Export canvas to various formats

### Library
- `GET /api/library` - Get starter block library
- `POST /api/library` - Add block to library

## Configuration

### Environment Variables

Create a `.env` file in the project root:

```env
# OpenRouter API key (for cloud LLM testing)
OPENROUTER_API_KEY=your_api_key_here

# Ollama URL (default: http://localhost:11434)
OLLAMA_URL=http://localhost:11434

# Default compression model
DEFAULT_COMPRESSION_MODEL=gemma2:2b
```

### Supported Models

**Token Counting:**
- GPT-4, GPT-4o, GPT-4o Mini
- GPT-3.5 Turbo
- Claude 3 Opus, Sonnet, Haiku
- Claude 3.5 Sonnet

**Compression (via Ollama):**
- gemma2:2b (default)
- Any Ollama-compatible model

**Testing:**
- Ollama local models
- OpenRouter cloud models (requires API key)

## Usage Guide

### Creating a Canvas

1. Start with an empty canvas or load from the library
2. Add blocks using the sidebar buttons or drag from the library
3. Arrange blocks by dragging to reorder
4. Edit block content inline or in the full editor

### Compressing Content

1. Click the compress icon on any block
2. Set target compression ratio (0.1 - 0.9)
3. Choose whether to preserve structure
4. Review the before/after comparison
5. Apply compression when satisfied

### Testing Prompts

1. Add your prompt blocks to the canvas
2. Click the "Test" button
3. Select provider (Ollama or OpenRouter)
4. Choose model and set temperature
5. View streaming responses in real-time

### Analyzing Coverage

1. Compress one or more blocks
2. Click the "Coverage" button
3. View semantic similarity scores
4. Check key concept preservation

### Managing Versions

1. Click "Versions" to save current state
2. Name your version for easy reference
3. Restore previous versions anytime
4. Compare versions to see changes

### Exporting

1. Click "Export" when ready
2. Choose format (OpenAI, Anthropic, LangChain, JSON)
3. Copy the generated code
4. Paste into your application

## CLI Commands

```bash
# Start the application
contextcraft serve

# Initialize database
contextcraft init-db

# Add a block to library
contextcraft add-block --type system --label "My Template" --content "..."

# Get help
contextcraft --help
```

## Development

### Backend Development

```bash
# Install dev dependencies
pip install -e ".[dev]"

# Run tests
pytest

# Format code
black server/ cli/
isort server/ cli/

# Type checking
mypy server/ cli/
```

### Frontend Development

```bash
cd frontend

# Start dev server
npm run dev

# Build for production
npm run build

# Run linter
npm run lint
```

## Docker

```bash
# Build image
docker build -t contextcraft .

# Run container
docker run -p 8000:8000 -p 5173:5173 contextcraft
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) for details.

## Acknowledgments

- Built with [FastAPI](https://fastapi.tiangolo.com/), [React](https://react.dev/), and [Vite](https://vitejs.dev/)
- Token counting powered by [tiktoken](https://github.com/openai/tiktoken)
- Semantic analysis using [sentence-transformers](https://www.sbert.net/)
- Drag and drop via [@hello-pangea/dnd](https://github.com/hello-pangea/dnd)
- Code editing with [CodeMirror](https://codemirror.net/)

## Support

- 🐛 [Issue Tracker](https://github.com/dakshjain-1616/ContextCraft/issues)
- 💬 [Discussions](https://github.com/dakshjain-1616/ContextCraft/discussions)
- 🌐 [Neo](https://heyneo.com)

---

Built with ❤️ for the LLM community
