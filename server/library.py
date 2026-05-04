"""Block Library API endpoints for reusable blocks."""
import json
import os
from datetime import datetime
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/library", tags=["library"])

# Data directory for storing library blocks
DATA_DIR = Path(__file__).parent.parent / "data"
LIBRARY_FILE = DATA_DIR / "block_library.json"


class BlockLibraryItem(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    block_type: str
    content_template: str
    tags: List[str] = Field(default_factory=list)
    variables: List[str] = Field(default_factory=list)
    usage_count: int = 0
    created_at: str
    updated_at: str


class BlockLibraryCreate(BaseModel):
    name: str
    description: Optional[str] = None
    block_type: str = "system"
    content_template: str
    tags: List[str] = Field(default_factory=list)
    variables: List[str] = Field(default_factory=list)


class BlockLibraryUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    block_type: Optional[str] = None
    content_template: Optional[str] = None
    tags: Optional[List[str]] = None
    variables: Optional[List[str]] = None


def ensure_data_dir():
    """Ensure data directory exists."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)


def load_library() -> List[dict]:
    """Load block library from file."""
    ensure_data_dir()
    if not LIBRARY_FILE.exists():
        # Initialize with default blocks
        default_blocks = get_default_blocks()
        save_library(default_blocks)
        return default_blocks
    
    with open(LIBRARY_FILE, "r") as f:
        return json.load(f)


def save_library(blocks: List[dict]):
    """Save block library to file."""
    ensure_data_dir()
    with open(LIBRARY_FILE, "w") as f:
        json.dump(blocks, f, indent=2)


def get_default_blocks() -> List[dict]:
    """Get the 10 default starter blocks."""
    now = datetime.now().isoformat()
    return [
        {
            "id": "block_system_template",
            "name": "System Prompt Template",
            "description": "Define AI behavior, personality, and constraints",
            "block_type": "system",
            "content_template": "You are a helpful AI assistant. You should:\n- Be concise and clear\n- Ask clarifying questions when needed\n- Admit when you don't know something\n- Follow ethical guidelines",
            "tags": ["template", "system", "behavior"],
            "variables": [],
            "usage_count": 0,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "block_user_query",
            "name": "User Query Template",
            "description": "Standard format for user questions and requests",
            "block_type": "user",
            "content_template": "I need help with {{task}}.\n\nContext:\n{{context}}\n\nSpecific requirements:\n- {{requirement_1}}\n- {{requirement_2}}\n\nPlease provide a detailed response.",
            "tags": ["template", "user", "query"],
            "variables": ["{{task}}", "{{context}}", "{{requirement_1}}", "{{requirement_2}}"],
            "usage_count": 0,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "block_api_docs",
            "name": "API Documentation",
            "description": "API reference with endpoints and examples",
            "block_type": "context",
            "content_template": "## API Documentation\n\n### Base URL\n`https://api.example.com/v1`\n\n### Authentication\nAll requests require an API key in the Authorization header.\n\n### Endpoints\n\n#### GET /resource\nRetrieve a list of resources.\n\n**Parameters:**\n- `limit` (optional): Number of items to return (default: 20)\n- `offset` (optional): Offset for pagination\n\n**Example Response:**\n```json\n{\n  \"data\": [],\n  \"total\": 100\n}\n```",
            "tags": ["api", "documentation", "reference"],
            "variables": [],
            "usage_count": 0,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "block_code_review",
            "name": "Code Review Guidelines",
            "description": "Criteria for reviewing code changes",
            "block_type": "instruction",
            "content_template": "Please review this code for:\n\n1. **Correctness**: Does it solve the intended problem?\n2. **Performance**: Are there any obvious inefficiencies?\n3. **Security**: Are there any security concerns?\n4. **Maintainability**: Is the code readable and well-documented?\n5. **Testing**: Are there adequate tests?\n6. **Style**: Does it follow project conventions?\n\nProvide specific line-by-line feedback where applicable.",
            "tags": ["code", "review", "guidelines"],
            "variables": [],
            "usage_count": 0,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "block_error_handling",
            "name": "Error Handling Patterns",
            "description": "Common error handling approaches and best practices",
            "block_type": "code",
            "content_template": "## Error Handling Best Practices\n\n### 1. Try-Catch with Specific Exceptions\n```python\ntry:\n    result = risky_operation()\nexcept ValueError as e:\n    logger.warning(f\"Invalid value: {e}\")\n    return default_value\nexcept Exception as e:\n    logger.error(f\"Unexpected error: {e}\")\n    raise\n```\n\n### 2. Result Pattern\n```python\nfrom typing import Union\n\ndef operation() -> Union[Success, Failure]:\n    try:\n        return Success(do_work())\n    except Exception as e:\n        return Failure(str(e))\n```\n\n### 3. Early Returns\n```python\ndef process(data):\n    if not data:\n        return None\n    if not validate(data):\n        raise ValidationError()\n    return transform(data)\n```",
            "tags": ["error", "handling", "patterns", "code"],
            "variables": [],
            "usage_count": 0,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "block_performance",
            "name": "Performance Requirements",
            "description": "Performance constraints and optimization guidelines",
            "block_type": "instruction",
            "content_template": "## Performance Requirements\n\n### Response Time\n- API endpoints: < 200ms (p95)\n- Database queries: < 50ms\n- Page load: < 2s\n\n### Resource Usage\n- Memory: < 512MB per worker\n- CPU: < 80% average utilization\n- Disk I/O: Minimize unnecessary writes\n\n### Optimization Guidelines\n1. Use caching for frequently accessed data\n2. Implement pagination for large datasets\n3. Use database indexes appropriately\n4. Batch operations where possible\n5. Profile before optimizing",
            "tags": ["performance", "requirements", "optimization"],
            "variables": [],
            "usage_count": 0,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "block_testing",
            "name": "Testing Instructions",
            "description": "Testing methodologies and best practices",
            "block_type": "instruction",
            "content_template": "## Testing Guidelines\n\n### Unit Tests\n- Test one thing per test\n- Use descriptive test names\n- Follow AAA pattern (Arrange, Act, Assert)\n- Mock external dependencies\n\n### Integration Tests\n- Test component interactions\n- Use test databases\n- Verify end-to-end flows\n\n### Test Data\n```python\n# Use factories, not fixtures\nuser = UserFactory.create()\n\n# Or parameterized tests\n@pytest.mark.parametrize(\"input,expected\", [\n    (\"valid\", True),\n    (\"invalid\", False),\n])\n```\n\n### Coverage Goals\n- Minimum 80% line coverage\n- 100% coverage for critical paths",
            "tags": ["testing", "guidelines", "best-practices"],
            "variables": [],
            "usage_count": 0,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "block_security",
            "name": "Security Guidelines",
            "description": "Security best practices and requirements",
            "block_type": "instruction",
            "content_template": "## Security Guidelines\n\n### Input Validation\n- Validate all user inputs\n- Use allowlists, not denylists\n- Sanitize data before display\n\n### Authentication & Authorization\n- Use strong password policies\n- Implement MFA where possible\n- Follow principle of least privilege\n- Use secure session management\n\n### Data Protection\n- Encrypt sensitive data at rest\n- Use TLS for data in transit\n- Never log sensitive information\n- Hash passwords with bcrypt/Argon2\n\n### Common Vulnerabilities to Avoid\n- SQL Injection (use parameterized queries)\n- XSS (escape output, CSP headers)\n- CSRF (use tokens)\n- IDOR (validate ownership)",
            "tags": ["security", "guidelines", "best-practices"],
            "variables": [],
            "usage_count": 0,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "block_context_building",
            "name": "Context Building Blocks",
            "description": "Reusable context snippets for common scenarios",
            "block_type": "context",
            "content_template": "## Project Context\n\n### Technology Stack\n- Backend: Python/FastAPI\n- Frontend: React/Vite\n- Database: PostgreSQL\n- Cache: Redis\n\n### Architecture\n- Microservices pattern\n- Event-driven communication\n- CQRS for read/write separation\n\n### Constraints\n- Must support 10k concurrent users\n- 99.9% uptime SLA\n- GDPR compliant\n\n### Current Sprint\nFocus: Performance optimization and caching layer implementation",
            "tags": ["context", "project", "architecture"],
            "variables": [],
            "usage_count": 0,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "block_output_format",
            "name": "Output Formatting Rules",
            "description": "Rules for structuring AI responses",
            "block_type": "instruction",
            "content_template": "## Output Format Requirements\n\nPlease format your response as follows:\n\n### 1. Summary (2-3 sentences)\nBrief overview of the solution/answer.\n\n### 2. Detailed Explanation\n- Use bullet points for clarity\n- Include code examples where relevant\n- Explain the 'why' not just the 'how'\n\n### 3. Action Items (if applicable)\n- [ ] Step 1\n- [ ] Step 2\n- [ ] Step 3\n\n### 4. Additional Resources\n- Link to relevant documentation\n- Related concepts to explore\n\nUse markdown formatting throughout.",
            "tags": ["formatting", "output", "rules", "template"],
            "variables": [],
            "usage_count": 0,
            "created_at": now,
            "updated_at": now
        }
    ]


@router.get("/", response_model=dict)
async def get_library_blocks():
    """Get all blocks in the library."""
    blocks = load_library()
    return {"blocks": blocks, "count": len(blocks)}


@router.post("/", response_model=dict)
async def create_library_block(block: BlockLibraryCreate):
    """Add a new block to the library."""
    blocks = load_library()
    
    new_block = {
        "id": f"block_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{os.urandom(4).hex()}",
        "name": block.name,
        "description": block.description,
        "block_type": block.block_type,
        "content_template": block.content_template,
        "tags": block.tags or [],
        "variables": block.variables or [],
        "usage_count": 0,
        "created_at": datetime.now().isoformat(),
        "updated_at": datetime.now().isoformat()
    }
    
    blocks.append(new_block)
    save_library(blocks)
    
    return {"block": new_block, "message": "Block added to library"}


@router.get("/{block_id}", response_model=dict)
async def get_library_block(block_id: str):
    """Get a specific block from the library."""
    blocks = load_library()
    
    for block in blocks:
        if block["id"] == block_id:
            return {"block": block}
    
    raise HTTPException(status_code=404, detail="Block not found")


@router.put("/{block_id}", response_model=dict)
async def update_library_block(block_id: str, updates: BlockLibraryUpdate):
    """Update a block in the library."""
    blocks = load_library()
    
    for i, block in enumerate(blocks):
        if block["id"] == block_id:
            if updates.name is not None:
                block["name"] = updates.name
            if updates.description is not None:
                block["description"] = updates.description
            if updates.block_type is not None:
                block["block_type"] = updates.block_type
            if updates.content_template is not None:
                block["content_template"] = updates.content_template
            if updates.tags is not None:
                block["tags"] = updates.tags
            if updates.variables is not None:
                block["variables"] = updates.variables
            
            block["updated_at"] = datetime.now().isoformat()
            blocks[i] = block
            save_library(blocks)
            
            return {"block": block, "message": "Block updated"}
    
    raise HTTPException(status_code=404, detail="Block not found")


@router.delete("/{block_id}")
async def delete_library_block(block_id: str):
    """Remove a block from the library."""
    blocks = load_library()
    
    for i, block in enumerate(blocks):
        if block["id"] == block_id:
            del blocks[i]
            save_library(blocks)
            return {"message": "Block deleted"}
    
    raise HTTPException(status_code=404, detail="Block not found")


@router.post("/use/{block_id}")
async def increment_usage(block_id: str):
    """Increment usage count for a block."""
    blocks = load_library()
    
    for block in blocks:
        if block["id"] == block_id:
            block["usage_count"] = block.get("usage_count", 0) + 1
            block["updated_at"] = datetime.now().isoformat()
            save_library(blocks)
            return {"message": "Usage count updated"}
    
    raise HTTPException(status_code=404, detail="Block not found")


@router.post("/reset")
async def reset_library():
    """Reset library to default blocks."""
    default_blocks = get_default_blocks()
    save_library(default_blocks)
    return {"message": "Library reset to defaults", "count": len(default_blocks)}
