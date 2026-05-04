"""
Compression module using Ollama Gemma for text compression with coherence checking.
"""
import json
import re
from typing import List, Optional

import httpx

from server.models import CompressionRequest, CompressionResponse


DEFAULT_OLLAMA_URL = "http://localhost:11434"


COMPRESSION_PROMPT_TEMPLATE = """You are a text compression expert. Your task is to compress the following text while preserving all key information, structure, and meaning.

COMPRESSION REQUIREMENTS:
- Target compression ratio: {target_ratio:.0%} (reduce to approximately {target_ratio:.0%} of original length)
- Preserve all key facts, data, and important details
- Maintain the original structure and flow
- Keep technical terms, names, and specific values intact
- Remove redundancy, filler words, and verbose phrasing
- Use concise language without losing meaning

{structure_instruction}

ORIGINAL TEXT:
---
{content}
---

COMPRESSED VERSION:
"""

STRUCTURE_PRESERVE_INSTRUCTION = """STRUCTURE PRESERVATION:
- Maintain paragraph breaks where they indicate topic shifts
- Preserve list structures and numbering
- Keep code blocks and technical formatting intact
- Maintain section headers if present"""

NO_STRUCTURE_INSTRUCTION = """STRUCTURE:
- Focus on information density over formatting
- You may restructure for conciseness"""


def extract_key_points(text: str) -> List[str]:
    """Extract potential key points from text for coherence checking."""
    points = []
    
    # Extract sentences that look like key facts
    sentences = re.split(r'[.!?]+', text)
    for sentence in sentences:
        sentence = sentence.strip()
        if len(sentence) > 20:
            # Look for sentences with numbers, proper nouns, or technical terms
            if re.search(r'\d+', sentence) or re.search(r'[A-Z][a-z]+ [A-Z][a-z]+', sentence):
                points.append(sentence[:200])  # Limit length
    
    # Extract list items
    list_items = re.findall(r'^[\s]*[-•*\d]+[.)]?\s+(.+)$', text, re.MULTILINE)
    points.extend(item.strip()[:200] for item in list_items if len(item.strip()) > 10)
    
    # Limit to top key points
    return points[:10]


def calculate_coherence_score(original: str, compressed: str) -> float:
    """
    Calculate a simple coherence score based on key point preservation.
    Returns a score between 0.0 and 1.0.
    """
    if not compressed:
        return 0.0
    
    original_points = extract_key_points(original)
    if not original_points:
        return 1.0  # Nothing to compare
    
    compressed_lower = compressed.lower()
    preserved = 0
    
    for point in original_points:
        # Check if key elements from the point are in compressed
        point_lower = point.lower()
        # Simple check: look for significant word overlap
        words = set(re.findall(r'\b\w{4,}\b', point_lower))
        if words:
            matches = sum(1 for word in words if word in compressed_lower)
            if matches / len(words) >= 0.3:  # At least 30% of significant words preserved
                preserved += 1
    
    return preserved / len(original_points)


def count_tokens_simple(text: str) -> int:
    """Simple token estimation (4 chars per token)."""
    return len(text) // 4 if text else 0


async def compress_with_ollama(
    content: str,
    target_ratio: float = 0.5,
    preserve_structure: bool = True,
    model: str = "gemma2:2b",
    ollama_url: str = DEFAULT_OLLAMA_URL,
    timeout: float = 60.0
) -> CompressionResponse:
    """
    Compress text using Ollama Gemma model.
    
    Args:
        content: The text to compress
        target_ratio: Target compression ratio (0.1 to 0.9)
        preserve_structure: Whether to preserve document structure
        model: The Ollama model to use
        ollama_url: URL of the Ollama server
        timeout: Request timeout in seconds
        
    Returns:
        CompressionResponse with compressed text and metadata
    """
    if not content or not content.strip():
        return CompressionResponse(
            original="",
            compressed="",
            original_tokens=0,
            compressed_tokens=0,
            compression_ratio=1.0,
            coherence_score=1.0,
            preserved_key_points=[]
        )
    
    # Prepare the prompt
    structure_instruction = STRUCTURE_PRESERVE_INSTRUCTION if preserve_structure else NO_STRUCTURE_INSTRUCTION
    prompt = COMPRESSION_PROMPT_TEMPLATE.format(
        content=content,
        target_ratio=target_ratio,
        structure_instruction=structure_instruction
    )
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{ollama_url}/api/generate",
                json={
                    "model": model,
                    "prompt": prompt,
                    "stream": False,
                    "options": {
                        "temperature": 0.3,
                        "top_p": 0.9,
                    }
                },
                timeout=timeout
            )
            
            if response.status_code != 200:
                raise Exception(f"Ollama API error: {response.status_code} - {response.text}")
            
            result = response.json()
            compressed = result.get("response", "").strip()
            
            # Clean up the response
            compressed = re.sub(r'^(COMPRESSED VERSION:?\s*)', '', compressed, flags=re.IGNORECASE)
            compressed = compressed.strip()
            
    except Exception as e:
        # Fallback: simple truncation-based compression
        target_length = int(len(content) * target_ratio)
        sentences = re.split(r'(?<=[.!?])\s+', content)
        compressed = ""
        for sentence in sentences:
            if len(compressed) + len(sentence) <= target_length:
                compressed += sentence + " "
            else:
                break
        compressed = compressed.strip()
    
    # Calculate metrics
    original_tokens = count_tokens_simple(content)
    compressed_tokens = count_tokens_simple(compressed)
    
    actual_ratio = compressed_tokens / original_tokens if original_tokens > 0 else 1.0
    coherence_score = calculate_coherence_score(content, compressed)
    key_points = extract_key_points(content)[:5]  # Top 5 key points
    
    return CompressionResponse(
        original=content,
        compressed=compressed,
        original_tokens=original_tokens,
        compressed_tokens=compressed_tokens,
        compression_ratio=round(actual_ratio, 3),
        coherence_score=round(coherence_score, 3),
        preserved_key_points=key_points
    )


async def process_compression_request(request: CompressionRequest) -> CompressionResponse:
    """
    Process a compression request.
    
    Args:
        request: CompressionRequest with content and parameters
        
    Returns:
        CompressionResponse with compressed text
    """
    return await compress_with_ollama(
        content=request.content,
        target_ratio=request.target_ratio,
        preserve_structure=request.preserve_structure,
        model=request.model
    )


def estimate_compression_quality(original: str, compressed: str) -> dict:
    """
    Estimate the quality of compression without making API calls.
    
    Args:
        original: Original text
        compressed: Compressed text
        
    Returns:
        Dictionary with quality metrics
    """
    if not original or not compressed:
        return {"error": "Empty input"}
    
    orig_tokens = count_tokens_simple(original)
    comp_tokens = count_tokens_simple(compressed)
    
    ratio = comp_tokens / orig_tokens if orig_tokens > 0 else 1.0
    coherence = calculate_coherence_score(original, compressed)
    
    # Quality rating
    if coherence >= 0.8 and ratio <= 0.6:
        rating = "excellent"
    elif coherence >= 0.6 and ratio <= 0.7:
        rating = "good"
    elif coherence >= 0.4:
        rating = "fair"
    else:
        rating = "poor"
    
    return {
        "compression_ratio": round(ratio, 3),
        "coherence_score": round(coherence, 3),
        "original_tokens": orig_tokens,
        "compressed_tokens": comp_tokens,
        "quality_rating": rating,
        "key_points_preserved": len(extract_key_points(original))
    }
