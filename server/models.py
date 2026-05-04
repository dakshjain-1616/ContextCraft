"""
Data models for ContextCraft.
"""
from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class BlockType(str, Enum):
    """Types of context blocks."""
    SYSTEM_PROMPT = "system_prompt"
    FEW_SHOT_EXAMPLE = "few_shot_example"
    RAG_CHUNK = "rag_chunk"
    TOOL_SCHEMA = "tool_schema"
    CONVERSATION_TURN = "conversation_turn"
    USER_MESSAGE = "user_message"
    SEPARATOR = "separator"


class Block(BaseModel):
    """Individual context block model."""
    id: str = Field(..., alias="block_id")
    type: BlockType = Field(..., alias="block_type")
    content: str
    label: str
    token_count: int = 0
    is_compressed: bool = False
    original_content: Optional[str] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)
    order: int = 0

    class Config:
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "block_id": "block-123",
                "block_type": "user_message",
                "content": "Hello, how can you help me?",
                "label": "User Query",
                "token_count": 7,
                "is_compressed": False,
                "order": 0
            }
        }


class Canvas(BaseModel):
    """Canvas model containing multiple blocks."""
    id: str = Field(..., alias="canvas_id")
    name: str
    blocks: List[Block] = Field(default_factory=list)
    target_model: str = "gpt-4"
    created_at: datetime = Field(default_factory=datetime.now)
    updated_at: datetime = Field(default_factory=datetime.now)
    version: int = 1

    def get_total_content(self) -> str:
        """Get combined content of all blocks."""
        return "\n\n".join([b.content for b in sorted(self.blocks, key=lambda x: x.order)])

    class Config:
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "canvas_id": "canvas-456",
                "name": "My Prompt",
                "target_model": "gpt-4",
                "blocks": [],
                "version": 1
            }
        }


class TokenCountRequest(BaseModel):
    """Request for token counting."""
    content: str
    model: Optional[str] = "gpt-4"


class TokenCountResponse(BaseModel):
    """Response for token counting."""
    token_count: int
    model: str
    max_tokens: int
    utilization_percent: float
    model_limits: Optional[Dict[str, int]] = None


class CompressionRequest(BaseModel):
    """Request for text compression."""
    block: Block
    target_reduction_pct: float = 0.5


class CompressionResponse(BaseModel):
    """Response for text compression."""
    original_content: str
    compressed_content: str
    original_tokens: int
    compressed_tokens: int
    tokens_saved: int
    similarity_score: float


class CoverageRequest(BaseModel):
    """Request for semantic coverage analysis."""
    blocks: List[Block]
    test_questions: List[str]
    model: str = "all-MiniLM-L6-v2"


class QuestionCoverage(BaseModel):
    """Coverage result for a single question."""
    question: str
    best_matching_block_id: Optional[str]
    coverage_score: float
    is_covered: bool


class CoverageResponse(BaseModel):
    """Response for semantic coverage analysis."""
    question_results: List[QuestionCoverage]
    total_coverage_score: float
    uncovered_questions: List[str]


class TestRequest(BaseModel):
    """Request for LLM testing."""
    blocks: List[Block]
    backend: str  # 'ollama' or 'openrouter'
    model_id: str
    stream: bool = True
    user_input: Optional[str] = None


class ExportRequest(BaseModel):
    """Request for code export."""
    blocks: List[Block]
    format: str  # 'openai', 'anthropic', 'langchain', 'raw'


class VersionSaveRequest(BaseModel):
    """Request to save a canvas version."""
    canvas_id: str
    snapshot: Canvas
    label: Optional[str] = None


class VersionCompareRequest(BaseModel):
    """Request to compare two versions."""
    version_id_1: str
    version_id_2: str


class BlockLibraryItem(BaseModel):
    """Item in the block library."""
    id: str
    name: str
    block_type: BlockType
    content_template: str
    description: Optional[str] = None
    tags: List[str] = Field(default_factory=list)
    variables: List[str] = Field(default_factory=list)
    usage_count: int = 0
