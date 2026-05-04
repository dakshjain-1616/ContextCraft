"""
Pricing module for fetching live model pricing from OpenRouter API.
"""
import json
import os
from datetime import datetime, timedelta
from typing import Dict, List, Optional

import httpx

from server.models import PricingResponse


OPENROUTER_API_URL = "https://openrouter.ai/api/v1"
CACHE_DURATION_MINUTES = 60  # Cache pricing data for 1 hour

# In-memory cache
_pricing_cache: Optional[Dict] = None
_cache_timestamp: Optional[datetime] = None


async def fetch_openrouter_models(
    api_key: Optional[str] = None
) -> List[Dict]:
    """
    Fetch available models from OpenRouter API.
    
    Args:
        api_key: Optional API key (not required for public endpoints)
        
    Returns:
        List of model dictionaries with pricing info
    """
    headers = {
        "Content-Type": "application/json",
        "HTTP-Referer": "https://contextcraft.app",
        "X-Title": "ContextCraft"
    }
    
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{OPENROUTER_API_URL}/models",
                headers=headers,
                timeout=30.0
            )
            
            if response.status_code == 200:
                data = response.json()
                return data.get("data", [])
            else:
                return []
    except Exception as e:
        return []


def parse_model_pricing(model: Dict) -> Dict:
    """
    Parse pricing information from a model dictionary.
    
    Args:
        model: Model dictionary from OpenRouter API
        
    Returns:
        Parsed model info with pricing
    """
    pricing = model.get("pricing", {})
    
    return {
        "id": model.get("id", "unknown"),
        "name": model.get("name", "Unknown Model"),
        "description": model.get("description", ""),
        "context_length": model.get("context_length", 0),
        "pricing": {
            "prompt": float(pricing.get("prompt", 0)),
            "completion": float(pricing.get("completion", 0)),
            "image": float(pricing.get("image", 0)) if pricing.get("image") else None,
            "request": float(pricing.get("request", 0)) if pricing.get("request") else None,
        },
        "per_call_cost": calculate_per_call_cost(pricing),
        "provider": extract_provider(model.get("id", "")),
        "architecture": model.get("architecture", {}),
    }


def extract_provider(model_id: str) -> str:
    """Extract provider name from model ID."""
    parts = model_id.split("/")
    if len(parts) > 1:
        return parts[0]
    return "openrouter"


def calculate_per_call_cost(pricing: Dict, tokens: int = 1000) -> Dict:
    """
    Calculate estimated cost per call.
    
    Args:
        pricing: Pricing dictionary
        tokens: Estimated tokens per call
        
    Returns:
        Cost breakdown
    """
    prompt_price = float(pricing.get("prompt", 0))
    completion_price = float(pricing.get("completion", 0))
    
    # Assume 70% prompt, 30% completion split
    prompt_tokens = int(tokens * 0.7)
    completion_tokens = int(tokens * 0.3)
    
    prompt_cost = (prompt_tokens / 1000) * prompt_price
    completion_cost = (completion_tokens / 1000) * completion_price
    
    return {
        "estimated_prompt_cost": round(prompt_cost, 6),
        "estimated_completion_cost": round(completion_cost, 6),
        "estimated_total_cost": round(prompt_cost + completion_cost, 6),
        "per_1k_tokens": round(prompt_price + completion_price, 6)
    }


def get_cached_pricing() -> Optional[PricingResponse]:
    """
    Get cached pricing if still valid.
    
    Returns:
        Cached PricingResponse or None
    """
    global _pricing_cache, _cache_timestamp
    
    if _pricing_cache is None or _cache_timestamp is None:
        return None
    
    age = datetime.utcnow() - _cache_timestamp
    if age > timedelta(minutes=CACHE_DURATION_MINUTES):
        return None
    
    return PricingResponse(
        models=_pricing_cache,
        last_updated=_cache_timestamp
    )


def cache_pricing(models: List[Dict]) -> None:
    """Cache pricing data."""
    global _pricing_cache, _cache_timestamp
    _pricing_cache = models
    _cache_timestamp = datetime.utcnow()


async def get_model_pricing(
    api_key: Optional[str] = None,
    use_cache: bool = True
) -> PricingResponse:
    """
    Get model pricing from OpenRouter.
    
    Args:
        api_key: Optional API key
        use_cache: Whether to use cached data
        
    Returns:
        PricingResponse with model pricing
    """
    # Check cache first
    if use_cache:
        cached = get_cached_pricing()
        if cached:
            return cached
    
    # Fetch fresh data
    models = await fetch_openrouter_models(api_key)
    
    if not models:
        # Return fallback data
        models = get_fallback_pricing()
    else:
        # Parse models
        models = [parse_model_pricing(m) for m in models]
        
        # Sort by provider and name
        models.sort(key=lambda m: (m["provider"], m["name"]))
        
        # Cache the results
        cache_pricing(models)
    
    return PricingResponse(
        models=models,
        last_updated=datetime.utcnow()
    )


def get_fallback_pricing() -> List[Dict]:
    """
    Get fallback pricing data when API is unavailable.
    
    Returns:
        List of model dictionaries
    """
    return [
        {
            "id": "openai/gpt-4o",
            "name": "GPT-4o",
            "description": "OpenAI's GPT-4o model",
            "context_length": 128000,
            "pricing": {
                "prompt": 0.005,
                "completion": 0.015,
                "image": None,
                "request": None
            },
            "per_call_cost": {
                "estimated_prompt_cost": 0.0035,
                "estimated_completion_cost": 0.0045,
                "estimated_total_cost": 0.008,
                "per_1k_tokens": 0.02
            },
            "provider": "openai",
            "architecture": {"modality": "text+image", "tokenizer": "o200k_base"}
        },
        {
            "id": "openai/gpt-4o-mini",
            "name": "GPT-4o Mini",
            "description": "OpenAI's smaller GPT-4o model",
            "context_length": 128000,
            "pricing": {
                "prompt": 0.00015,
                "completion": 0.0006,
                "image": None,
                "request": None
            },
            "per_call_cost": {
                "estimated_prompt_cost": 0.000105,
                "estimated_completion_cost": 0.00018,
                "estimated_total_cost": 0.000285,
                "per_1k_tokens": 0.00075
            },
            "provider": "openai",
            "architecture": {"modality": "text+image", "tokenizer": "o200k_base"}
        },
        {
            "id": "anthropic/claude-3.5-sonnet",
            "name": "Claude 3.5 Sonnet",
            "description": "Anthropic's Claude 3.5 Sonnet",
            "context_length": 200000,
            "pricing": {
                "prompt": 0.003,
                "completion": 0.015,
                "image": None,
                "request": None
            },
            "per_call_cost": {
                "estimated_prompt_cost": 0.0021,
                "estimated_completion_cost": 0.0045,
                "estimated_total_cost": 0.0066,
                "per_1k_tokens": 0.018
            },
            "provider": "anthropic",
            "architecture": {"modality": "text+image", "tokenizer": "claude"}
        },
        {
            "id": "anthropic/claude-3-haiku",
            "name": "Claude 3 Haiku",
            "description": "Anthropic's fastest Claude model",
            "context_length": 200000,
            "pricing": {
                "prompt": 0.00025,
                "completion": 0.00125,
                "image": None,
                "request": None
            },
            "per_call_cost": {
                "estimated_prompt_cost": 0.000175,
                "estimated_completion_cost": 0.000375,
                "estimated_total_cost": 0.00055,
                "per_1k_tokens": 0.0015
            },
            "provider": "anthropic",
            "architecture": {"modality": "text+image", "tokenizer": "claude"}
        },
        {
            "id": "meta-llama/llama-3.1-70b-instruct",
            "name": "Llama 3.1 70B",
            "description": "Meta's Llama 3.1 70B Instruct",
            "context_length": 128000,
            "pricing": {
                "prompt": 0.0004,
                "completion": 0.0004,
                "image": None,
                "request": None
            },
            "per_call_cost": {
                "estimated_prompt_cost": 0.00028,
                "estimated_completion_cost": 0.00012,
                "estimated_total_cost": 0.0004,
                "per_1k_tokens": 0.0008
            },
            "provider": "meta-llama",
            "architecture": {"modality": "text", "tokenizer": "llama"}
        },
        {
            "id": "google/gemma-2-9b-it",
            "name": "Gemma 2 9B",
            "description": "Google's Gemma 2 9B Instruct",
            "context_length": 8192,
            "pricing": {
                "prompt": 0.0001,
                "completion": 0.0001,
                "image": None,
                "request": None
            },
            "per_call_cost": {
                "estimated_prompt_cost": 0.00007,
                "estimated_completion_cost": 0.00003,
                "estimated_total_cost": 0.0001,
                "per_1k_tokens": 0.0002
            },
            "provider": "google",
            "architecture": {"modality": "text", "tokenizer": "gemma"}
        }
    ]


def format_price_per_1k(price: float) -> str:
    """Format price as $X.XX per 1K tokens."""
    if price < 0.001:
        return f"${price*100:.4f} per 100K"
    return f"${price:.4f} per 1K"


def get_model_by_id(
    model_id: str,
    api_key: Optional[str] = None
) -> Optional[Dict]:
    """
    Get pricing for a specific model.
    
    Args:
        model_id: The model ID
        api_key: Optional API key
        
    Returns:
        Model dictionary or None
    """
    # Check cache first
    if _pricing_cache:
        for model in _pricing_cache:
            if model["id"] == model_id:
                return model
    
    # Check fallback data
    fallback = get_fallback_pricing()
    for model in fallback:
        if model["id"] == model_id:
            return model
    
    return None
