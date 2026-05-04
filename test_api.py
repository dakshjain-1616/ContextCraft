#!/usr/bin/env python3
"""Quick test script to verify API endpoints work with correct field names."""
import json
import sys
sys.path.insert(0, '/root/may4_all/projects/contextcraft')

from server.models import Block, BlockType, CoverageRequest, TokenCountRequest
from server.tokenizer import count_tokens_for_blocks, MODEL_LIMITS
from server.coverage import process_coverage_request

print("=" * 60)
print("API Field Name Verification Tests")
print("=" * 60)

# Test 1: Verify Block model accepts block_id and block_type
print("\n1. Testing Block model with block_id and block_type...")
try:
    block = Block(
        block_id="test-block-123",
        block_type=BlockType.USER_MESSAGE,
        content="This is a test message",
        label="Test Block"
    )
    print(f"   ✓ Block created successfully")
    print(f"   - id (internal): {block.id}")
    print(f"   - type (internal): {block.type}")
    print(f"   - model_dump shows block_id: {'block_id' in block.model_dump(by_alias=True)}")
    print(f"   - model_dump shows block_type: {'block_type' in block.model_dump(by_alias=True)}")
except Exception as e:
    print(f"   ✗ Failed: {e}")

# Test 2: Verify tokenizer works with block_id/block_type
print("\n2. Testing tokenizer with block_id/block_type...")
try:
    blocks_data = [
        {"block_id": "block-1", "block_type": "system_prompt", "content": "You are a helpful assistant."},
        {"block_id": "block-2", "block_type": "user_message", "content": "Hello, how are you?"},
    ]
    result = count_tokens_for_blocks(blocks_data, model="gpt-4")
    print(f"   ✓ Tokenizer works with block_id/block_type")
    print(f"   - Total tokens: {result['total_tokens']}")
    print(f"   - Model limits: {list(result['model_limits'].keys())}")
except Exception as e:
    print(f"   ✗ Failed: {e}")

# Test 3: Verify MODEL_LIMITS has all 6 models
print("\n3. Testing MODEL_LIMITS...")
expected_models = ['gemma4_e4b', 'qwen3_8b', 'deepseek_v4_flash', 'mistral_small_4', 'gpt5', 'claude_sonnet']
missing = [m for m in expected_models if m not in MODEL_LIMITS]
if missing:
    print(f"   ✗ Missing models: {missing}")
else:
    print(f"   ✓ All 6 models present in MODEL_LIMITS")
    for model in expected_models:
        print(f"   - {model}: {MODEL_LIMITS[model]:,} tokens")

# Test 4: Verify CoverageRequest accepts blocks with block_id/block_type
print("\n4. Testing CoverageRequest model...")
try:
    blocks = [
        Block(block_id="block-1", block_type=BlockType.SYSTEM_PROMPT, content="System instructions here.", label="System"),
        Block(block_id="block-2", block_type=BlockType.USER_MESSAGE, content="User question here.", label="User")
    ]
    request = CoverageRequest(
        blocks=blocks,
        test_questions=["What are the instructions?", "What is the question?"],
        model="all-MiniLM-L6-v2"
    )
    print(f"   ✓ CoverageRequest created successfully")
    print(f"   - Blocks: {len(request.blocks)}")
    print(f"   - Questions: {len(request.test_questions)}")
    print(f"   - First block id: {request.blocks[0].id}")
    print(f"   - First block type: {request.blocks[0].type}")
except Exception as e:
    print(f"   ✗ Failed: {e}")

print("\n" + "=" * 60)
print("All API field name tests completed!")
print("=" * 60)
