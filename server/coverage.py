"""
Semantic coverage analysis using sentence-transformers.
"""
from typing import Dict, List, Optional

import numpy as np
from sentence_transformers import SentenceTransformer, util

from server.models import CoverageRequest, CoverageResponse, QuestionCoverage


# Default model for semantic similarity
DEFAULT_MODEL = "all-MiniLM-L6-v2"

# Cache for loaded models
_model_cache: Dict[str, SentenceTransformer] = {}


def get_model(model_name: str = DEFAULT_MODEL) -> SentenceTransformer:
    """Get or load a sentence transformer model."""
    if model_name not in _model_cache:
        _model_cache[model_name] = SentenceTransformer(model_name)
    return _model_cache[model_name]


async def process_coverage_request(request: CoverageRequest) -> CoverageResponse:
    """
    Process a coverage analysis request.
    Analyzes how well the provided blocks cover a set of test questions.
    """
    if not request.blocks or not request.test_questions:
        return CoverageResponse(
            question_results=[],
            total_coverage_score=0.0,
            uncovered_questions=request.test_questions
        )

    model = get_model(request.model)
    
    # Embed all blocks and questions
    block_contents = [b.content for b in request.blocks]
    block_ids = [b.id for b in request.blocks]
    
    block_embeddings = model.encode(block_contents, convert_to_tensor=True)
    question_embeddings = model.encode(request.test_questions, convert_to_tensor=True)
    
    # Calculate cosine similarity matrix [num_questions, num_blocks]
    cosine_scores = util.cos_sim(question_embeddings, block_embeddings)
    
    question_results = []
    uncovered_questions = []
    total_score_sum = 0.0
    
    for i, question in enumerate(request.test_questions):
        # Find the block with the highest similarity to this question
        best_block_idx = int(np.argmax(cosine_scores[i].cpu().numpy()))
        best_score = float(cosine_scores[i][best_block_idx])
        
        is_covered = best_score > 0.7
        
        result = QuestionCoverage(
            question=question,
            best_matching_block_id=block_ids[best_block_idx],
            coverage_score=round(best_score, 3),
            is_covered=is_covered
        )
        
        question_results.append(result)
        total_score_sum += best_score
        
        if best_score < 0.5:
            uncovered_questions.append(question)
            
    avg_score = total_score_sum / len(request.test_questions)
    
    return CoverageResponse(
        question_results=question_results,
        total_coverage_score=round(avg_score, 3),
        uncovered_questions=uncovered_questions
    )
