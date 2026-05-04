"""
Tokenization module using tiktoken for accurate token counting.
"""
from typing import Dict, List, Optional, Tuple

import tiktoken

from server.models import TokenCountRequest, TokenCountResponse


# Model token limits mapping
MODEL_LIMITS = {
    "gemma4_e4b": 256000,
    "qwen3_8b": 32000,
    "deepseek_v4_flash": 1000000,
    "mistral_small_4": 128000,
    "gpt5": 128000,
    "claude_sonnet": 200000,
    # Fallback/Default
    "gpt-4": 8192,
    "default": 4096,
}

# Mapping of model names to tiktoken encodings
ENCODING_MAP = {
    "gpt-4": "cl100k_base",
    "gpt-5": "cl100k_base",
    "claude_sonnet": "cl100k_base",
    "gemma4_e4b": "cl100k_base",
    "qwen3_8b": "cl100k_base",
    "deepseek_v4_flash": "cl100k_base",
    "mistral_small_4": "cl100k_base",
}


def get_encoding_for_model(model: str) -> str:
    """Get the appropriate tiktoken encoding for a model."""
    if model in ENCODING_MAP:
        return ENCODING_MAP[model]
    return "cl100k_base"


def get_model_limit(model: str) -> int:
    """Get the token limit for a model."""
    if model in MODEL_LIMITS:
        return MODEL_LIMITS[model]
    return MODEL_LIMITS.get("default", 4096)


def count_tokens(text: str, model: str = "gpt-4") -> int:
    """Count tokens in text using tiktoken."""
    if not text:
        return 0
    try:
        encoding_name = get_encoding_for_model(model)
        encoding = tiktoken.get_encoding(encoding_name)
        tokens = encoding.encode(text)
        return len(tokens)
    except Exception:
        return len(text) // 4


def count_tokens_for_blocks(blocks: List[Dict], model: str = "gpt-4") -> Dict:
    """Count tokens for multiple blocks with individual and total counts."""
    results = {
        "blocks": [],
        "total_tokens": 0,
        "model": model,
        "max_tokens": get_model_limit(model),
        "model_limits": MODEL_LIMITS
    }
    
    for block in blocks:
        content = block.get("content", "")
        token_count = count_tokens(content, model)
        
        block_result = {
            "id": block.get("block_id") or block.get("id"),
            "tokens": token_count,
        }
        results["blocks"].append(block_result)
        results["total_tokens"] += token_count
    
    return results


def process_tokenize_request(request: TokenCountRequest) -> TokenCountResponse:
    """Process a tokenization request."""
    token_count = count_tokens(request.content, request.model or "gpt-4")
    max_tokens = get_model_limit(request.model or "gpt-4")
    utilization = (token_count / max_tokens * 100) if max_tokens > 0 else 0
    
    return TokenCountResponse(
        token_count=token_count,
        model=request.model or "gpt-4",
        max_tokens=max_tokens,
        utilization_percent=round(utilization, 2),
        model_limits=MODEL_LIMITS
    )
