"""
LLM testing module with streaming support via Ollama and OpenRouter.
"""
import json
import os
from typing import AsyncGenerator, Dict, List, Optional

import httpx

from server.models import TestRequest


DEFAULT_OLLAMA_URL = "http://localhost:11434"
OPENROUTER_API_URL = "https://openrouter.ai/api/v1"


async def stream_ollama_response(
    messages: List[Dict[str, str]],
    model: str,
    temperature: float = 0.7,
    max_tokens: Optional[int] = None,
    ollama_url: str = DEFAULT_OLLAMA_URL
) -> AsyncGenerator[str, None]:
    """
    Stream responses from Ollama API.
    
    Args:
        messages: List of message dicts with 'role' and 'content'
        model: The Ollama model name
        temperature: Sampling temperature
        max_tokens: Maximum tokens to generate
        ollama_url: URL of the Ollama server
        
    Yields:
        Chunks of the generated response
    """
    try:
        async with httpx.AsyncClient() as client:
            payload = {
                "model": model,
                "messages": messages,
                "stream": True,
                "options": {
                    "temperature": temperature,
                }
            }
            
            if max_tokens:
                payload["options"]["num_predict"] = max_tokens
            
            async with client.stream(
                "POST",
                f"{ollama_url}/api/chat",
                json=payload,
                timeout=120.0
            ) as response:
                if response.status_code != 200:
                    error_text = await response.aread()
                    yield json.dumps({
                        "error": f"Ollama API error: {response.status_code}",
                        "details": error_text.decode()[:500]
                    })
                    return
                
                async for line in response.aiter_lines():
                    if not line.strip():
                        continue
                    
                    try:
                        data = json.loads(line)
                        
                        # Check for completion
                        if data.get("done", False):
                            # Send final stats
                            stats = {
                                "done": True,
                                "total_duration": data.get("total_duration"),
                                "load_duration": data.get("load_duration"),
                                "prompt_eval_count": data.get("prompt_eval_count"),
                                "eval_count": data.get("eval_count"),
                            }
                            yield json.dumps({"stats": stats})
                            break
                        
                        # Extract message content
                        message = data.get("message", {})
                        content = message.get("content", "")
                        
                        if content:
                            yield json.dumps({"content": content})
                            
                    except json.JSONDecodeError:
                        continue
                        
    except Exception as e:
        yield json.dumps({"error": f"Streaming error: {str(e)}"})


async def stream_openrouter_response(
    messages: List[Dict[str, str]],
    model: str,
    temperature: float = 0.7,
    max_tokens: Optional[int] = None,
    api_key: Optional[str] = None
) -> AsyncGenerator[str, None]:
    """
    Stream responses from OpenRouter API.
    
    Args:
        messages: List of message dicts with 'role' and 'content'
        model: The OpenRouter model ID
        temperature: Sampling temperature
        max_tokens: Maximum tokens to generate
        api_key: OpenRouter API key (defaults to OPENROUTER_API_KEY env var)
        
    Yields:
        Chunks of the generated response
    """
    api_key = api_key or os.environ.get("OPENROUTER_API_KEY")
    
    if not api_key:
        yield json.dumps({"error": "OpenRouter API key not found. Set OPENROUTER_API_KEY environment variable."})
        return
    
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://contextcraft.app",
        "X-Title": "ContextCraft"
    }
    
    try:
        async with httpx.AsyncClient() as client:
            payload = {
                "model": model,
                "messages": messages,
                "stream": True,
                "temperature": temperature,
            }
            
            if max_tokens:
                payload["max_tokens"] = max_tokens
            
            async with client.stream(
                "POST",
                f"{OPENROUTER_API_URL}/chat/completions",
                headers=headers,
                json=payload,
                timeout=120.0
            ) as response:
                if response.status_code != 200:
                    error_text = await response.aread()
                    yield json.dumps({
                        "error": f"OpenRouter API error: {response.status_code}",
                        "details": error_text.decode()[:500]
                    })
                    return
                
                async for line in response.aiter_lines():
                    if not line.strip():
                        continue
                    
                    # OpenRouter sends SSE format: data: {...}
                    if line.startswith("data: "):
                        line = line[6:]  # Remove "data: " prefix
                    
                    if line == "[DONE]":
                        yield json.dumps({"done": True})
                        break
                    
                    try:
                        data = json.loads(line)
                        
                        # Extract delta content from choices
                        choices = data.get("choices", [])
                        if choices:
                            delta = choices[0].get("delta", {})
                            content = delta.get("content", "")
                            
                            if content:
                                yield json.dumps({"content": content})
                        
                        # Check for finish reason
                        if choices and choices[0].get("finish_reason"):
                            usage = data.get("usage", {})
                            yield json.dumps({
                                "done": True,
                                "usage": usage
                            })
                            break
                            
                    except json.JSONDecodeError:
                        continue
                        
    except Exception as e:
        yield json.dumps({"error": f"OpenRouter streaming error: {str(e)}"})


async def test_llm_streaming(request: TestRequest) -> AsyncGenerator[str, None]:
    """
    Stream LLM responses based on the request provider.
    
    Args:
        request: TestRequest with messages, model, and provider
        
    Yields:
        JSON strings with content chunks or error messages
    """
    if request.provider == "ollama":
        async for chunk in stream_ollama_response(
            messages=request.messages,
            model=request.model,
            temperature=request.temperature,
            max_tokens=request.max_tokens
        ):
            yield chunk
    elif request.provider == "openrouter":
        async for chunk in stream_openrouter_response(
            messages=request.messages,
            model=request.model,
            temperature=request.temperature,
            max_tokens=request.max_tokens
        ):
            yield chunk
    else:
        yield json.dumps({"error": f"Unknown provider: {request.provider}"})


async def test_llm_non_streaming(request: TestRequest) -> Dict:
    """
    Non-streaming LLM test for simpler use cases.
    
    Args:
        request: TestRequest with messages, model, and provider
        
    Returns:
        Dictionary with response or error
    """
    full_response = []
    error = None
    
    async for chunk in test_llm_streaming(request):
        try:
            data = json.loads(chunk)
            if "error" in data:
                error = data["error"]
                break
            if "content" in data:
                full_response.append(data["content"])
            if data.get("done"):
                break
        except json.JSONDecodeError:
            continue
    
    if error:
        return {"error": error}
    
    return {
        "response": "".join(full_response),
        "model": request.model,
        "provider": request.provider
    }


def format_messages_for_provider(
    blocks: List[Dict],
    provider: str = "ollama"
) -> List[Dict[str, str]]:
    """
    Format canvas blocks into messages for LLM providers.
    
    Args:
        blocks: List of block dictionaries
        provider: The target provider (ollama or openrouter)
        
    Returns:
        List of formatted message dictionaries
    """
    messages = []
    
    for block in sorted(blocks, key=lambda b: b.get("order", 0)):
        block_type = block.get("type", "user")
        content = block.get("content", "").strip()
        
        if not content:
            continue
        
        # Map block types to message roles
        role_mapping = {
            "system": "system",
            "user": "user",
            "assistant": "assistant",
            "context": "system",
            "instruction": "system",
            "example": "user",
            "code": "user",
            "output": "assistant"
        }
        
        role = role_mapping.get(block_type, "user")
        
        # For OpenRouter, combine context/instruction blocks
        if provider == "openrouter" and block_type in ["context", "instruction"]:
            content = f"[{block_type.upper()}]\n{content}"
        
        messages.append({
            "role": role,
            "content": content
        })
    
    return messages


async def check_ollama_health(ollama_url: str = DEFAULT_OLLAMA_URL) -> Dict:
    """
    Check if Ollama server is running and list available models.
    
    Args:
        ollama_url: URL of the Ollama server
        
    Returns:
        Dictionary with status and available models
    """
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{ollama_url}/api/tags",
                timeout=10.0
            )
            
            if response.status_code == 200:
                data = response.json()
                models = [m.get("name", "unknown") for m in data.get("models", [])]
                return {
                    "status": "healthy",
                    "available": True,
                    "models": models
                }
            else:
                return {
                    "status": "error",
                    "available": False,
                    "error": f"HTTP {response.status_code}"
                }
    except Exception as e:
        return {
            "status": "unreachable",
            "available": False,
            "error": str(e)
        }


async def check_openrouter_health(api_key: Optional[str] = None) -> Dict:
    """
    Check OpenRouter API status.
    
    Args:
        api_key: Optional API key to test
        
    Returns:
        Dictionary with status
    """
    api_key = api_key or os.environ.get("OPENROUTER_API_KEY")
    
    if not api_key:
        return {
            "status": "no_key",
            "available": False,
            "error": "OPENROUTER_API_KEY not set"
        }
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                "https://openrouter.ai/api/v1/auth/key",
                headers={"Authorization": f"Bearer {api_key}"},
                timeout=10.0
            )
            
            if response.status_code == 200:
                return {
                    "status": "healthy",
                    "available": True
                }
            else:
                return {
                    "status": "error",
                    "available": False,
                    "error": f"HTTP {response.status_code}"
                }
    except Exception as e:
        return {
            "status": "unreachable",
            "available": False,
            "error": str(e)
        }
