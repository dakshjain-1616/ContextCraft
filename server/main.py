"""
ContextCraft FastAPI Application
"""
import json
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncGenerator, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from server.models import (
    BlockLibraryItem,
    Canvas,
    CompressionRequest,
    CoverageRequest,
    ExportRequest,
    TestRequest,
    TokenCountRequest,
    VersionCompareRequest,
    VersionSaveRequest,
)
from server.tokenizer import count_tokens_for_blocks, process_tokenize_request
from server.compress import process_compression_request
from server.tester import test_llm_streaming, check_ollama_health, check_openrouter_health
from server.coverage import process_coverage_request
from server.versions import (
    init_database,
    save_version,
    get_versions,
    get_version,
    compare_versions,
    restore_version,
    get_library_blocks,
    add_block_to_library,
    increment_block_usage,
)
from server.export import process_export_request, get_available_formats
from server.pricing import get_model_pricing, get_model_by_id


# Database path
DB_PATH = Path("./data/contextcraft.db")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler."""
    # Startup
    init_database(DB_PATH)
    print("Database initialized")
    yield
    # Shutdown
    print("Shutting down...")


# Create FastAPI app
app = FastAPI(
    title="ContextCraft API",
    description="A canvas-based interactive workbench for assembling, compressing, testing, and versioning LLM context windows",
    version="0.1.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Health check endpoint
@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "version": "0.1.0"}


# Tokenize endpoint
@app.post("/api/tokenize")
async def tokenize(request: TokenCountRequest):
    """
    Count tokens in text using tiktoken.
    """
    try:
        result = process_tokenize_request(request)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/tokenize/blocks")
async def tokenize_blocks(data: dict):
    """
    Count tokens for multiple blocks.
    """
    try:
        blocks = data.get("blocks", [])
        model = data.get("model", "gpt-4")
        result = count_tokens_for_blocks(blocks, model)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Compression endpoint
@app.post("/api/compress")
async def compress(request: CompressionRequest):
    """
    Compress text using Ollama Gemma.
    """
    try:
        result = await process_compression_request(request)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Test endpoint (streaming)
@app.post("/api/test")
async def test_llm(request: TestRequest):
    """
    Test LLM with streaming response.
    """
    if request.stream:
        async def event_generator():
            async for chunk in test_llm_streaming(request):
                yield f"data: {chunk}\n\n"
            yield "data: [DONE]\n\n"
        
        return StreamingResponse(
            event_generator(),
            media_type="text/event-stream"
        )
    else:
        # Non-streaming response
        from server.tester import test_llm_non_streaming
        result = await test_llm_non_streaming(request)
        if "error" in result:
            raise HTTPException(status_code=500, detail=result["error"])
        return result


# Coverage endpoint
@app.post("/api/coverage")
async def coverage(request: CoverageRequest):
    """
    Analyze semantic coverage between original and compressed text.
    """
    try:
        result = await process_coverage_request(request)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Version endpoints
@app.post("/api/versions/save")
async def save_canvas_version(request: VersionSaveRequest):
    """
    Save a canvas version.
    """
    try:
        result = save_version(request, DB_PATH)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/versions/{canvas_id}")
async def get_canvas_versions(canvas_id: str):
    """
    Get all versions for a canvas.
    """
    try:
        versions = get_versions(canvas_id, DB_PATH)
        return {"versions": versions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/versions/detail/{version_id}")
async def get_version_detail(version_id: str):
    """
    Get a specific version.
    """
    try:
        version = get_version(version_id, DB_PATH)
        if not version:
            raise HTTPException(status_code=404, detail="Version not found")
        return version
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/versions/compare")
async def compare_canvas_versions(request: VersionCompareRequest):
    """
    Compare two versions.
    """
    try:
        result = compare_versions(request, DB_PATH)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/versions/restore/{version_id}")
async def restore_canvas_version(version_id: str):
    """
    Restore a canvas from a version.
    """
    try:
        canvas = restore_version(version_id, DB_PATH)
        if not canvas:
            raise HTTPException(status_code=404, detail="Version not found")
        return canvas
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Export endpoints
@app.post("/api/export")
async def export_canvas(request: ExportRequest):
    """
    Export canvas to code.
    """
    try:
        result = process_export_request(request)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/export/formats")
async def get_export_formats():
    """
    Get available export formats.
    """
    return {"formats": get_available_formats()}


# Pricing endpoints
@app.get("/api/pricing")
async def get_pricing():
    """
    Get model pricing from OpenRouter.
    """
    try:
        result = await get_model_pricing()
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/pricing/{model_id}")
async def get_specific_model_pricing(model_id: str):
    """
    Get pricing for a specific model.
    """
    try:
        model = get_model_by_id(model_id)
        if not model:
            raise HTTPException(status_code=404, detail="Model not found")
        return model
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Block Library endpoints
@app.get("/api/library")
async def get_library():
    """
    Get all blocks from the library.
    """
    try:
        blocks = get_library_blocks(db_path=DB_PATH)
        return {"blocks": blocks}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/library")
async def add_to_library(block: dict):
    """
    Add a block to the library.
    """
    try:
        result = add_block_to_library(
            name=block.get("name"),
            block_type=block.get("block_type"),
            content_template=block.get("content_template"),
            description=block.get("description"),
            tags=block.get("tags"),
            variables=block.get("variables"),
            db_path=DB_PATH
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/library/use/{block_id}")
async def use_library_block(block_id: str):
    """
    Increment usage count for a library block.
    """
    try:
        success = increment_block_usage(block_id, DB_PATH)
        if not success:
            raise HTTPException(status_code=404, detail="Block not found")
        return {"success": True}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Canvas management endpoints
@app.post("/api/canvas")
async def create_canvas(data: dict):
    """
    Create a new canvas.
    """
    try:
        canvas = Canvas(
            name=data.get("name", "Untitled Canvas"),
            description=data.get("description"),
            target_model=data.get("target_model"),
            max_tokens=data.get("max_tokens")
        )
        return canvas
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/canvas/validate")
async def validate_canvas(canvas: Canvas):
    """
    Validate a canvas configuration.
    """
    try:
        total_content = canvas.get_total_content()
        token_count = len(total_content.split())  # Rough estimate
        
        return {
            "valid": True,
            "block_count": len(canvas.blocks),
            "total_content_length": len(total_content),
            "estimated_tokens": token_count,
            "warnings": []
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Health check for providers
@app.get("/api/health/ollama")
async def ollama_health():
    """
    Check Ollama server health.
    """
    try:
        result = await check_ollama_health()
        return result
    except Exception as e:
        return {"status": "error", "available": False, "error": str(e)}


@app.get("/api/health/openrouter")
async def openrouter_health():
    """
    Check OpenRouter API health.
    """
    try:
        result = await check_openrouter_health()
        return result
    except Exception as e:
        return {"status": "error", "available": False, "error": str(e)}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
