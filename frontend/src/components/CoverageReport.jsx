import React, { useState, useEffect } from 'react';
import { BarChart3, RefreshCw, CheckCircle, AlertCircle, XCircle } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function CoverageReport({ blocks, onClose }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [model, setModel] = useState('all-MiniLM-L6-v2');
  const [testQuestions, setTestQuestions] = useState([
    'What is the main topic of this context?',
    'What instructions are provided?',
    'What examples are given?'
  ]);
  const [newQuestion, setNewQuestion] = useState('');

  // Auto-analyze when component mounts if blocks are provided
  useEffect(() => {
    if (blocks && blocks.length > 0) {
      analyzeCoverage();
    }
  }, []);

  const analyzeCoverage = async () => {
    if (!blocks || blocks.length === 0) {
      setError('No blocks provided for coverage analysis');
      return;
    }

    if (testQuestions.length === 0) {
      setError('Please add at least one test question');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Format blocks for backend API - use block_id and block_type
      const formattedBlocks = blocks.map(b => ({
        block_id: b.id,
        block_type: b.type,
        content: b.content,
        label: b.label || `${b.type} Block`,
        token_count: b.token_count || 0,
        is_compressed: b.is_compressed || false,
        metadata: b.metadata || {}
      }));

      const response = await axios.post(`${API_BASE_URL}/api/coverage`, {
        blocks: formattedBlocks,
        test_questions: testQuestions,
        model: model
      });

      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const addQuestion = () => {
    if (newQuestion.trim()) {
      setTestQuestions([...testQuestions, newQuestion.trim()]);
      setNewQuestion('');
    }
  };

  const removeQuestion = (index) => {
    setTestQuestions(testQuestions.filter((_, i) => i !== index));
  };

  const getScoreColor = (score) => {
    if (score >= 0.7) return 'text-green-600';
    if (score >= 0.5) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBg = (score) => {
    if (score >= 0.7) return 'bg-green-100';
    if (score >= 0.5) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  const getCoverageStatus = (score) => {
    if (score >= 0.7) return { icon: CheckCircle, color: 'text-green-500', label: 'Covered' };
    if (score >= 0.5) return { icon: AlertCircle, color: 'text-yellow-500', label: 'Partial' };
    return { icon: XCircle, color: 'text-red-500', label: 'Uncovered' };
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-blue-500" />
          Semantic Coverage Analysis
        </h2>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 text-2xl"
        >
          ×
        </button>
      </div>

      {/* Configuration */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Embedding Model
          </label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all-MiniLM-L6-v2">all-MiniLM-L6-v2 (Fast)</option>
            <option value="all-MiniLM-L12-v2">all-MiniLM-L12-v2 (Better)</option>
            <option value="all-mpnet-base-v2">all-mpnet-base-v2 (Best)</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Test Questions ({testQuestions.length})
          </label>
          <div className="text-sm text-gray-600">
            {blocks?.length || 0} blocks being analyzed
          </div>
        </div>
      </div>

      {/* Test Questions Input */}
      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Test Questions
        </label>
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {testQuestions.map((q, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-xs text-gray-400 w-6">{i + 1}.</span>
              <span className="flex-1 text-sm text-gray-700 truncate">{q}</span>
              <button
                onClick={() => removeQuestion(i)}
                className="text-red-400 hover:text-red-600"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2 mt-2">
          <input
            type="text"
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addQuestion()}
            placeholder="Add a test question..."
            className="flex-1 border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
          />
          <button
            onClick={addQuestion}
            disabled={!newQuestion.trim()}
            className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
          >
            Add
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500" />
          <span className="text-sm text-red-700">{error}</span>
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="mb-6 space-y-4">
          {/* Overall Score */}
          <div className={`p-4 rounded-lg ${getScoreBg(result.total_coverage_score)}`}>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-gray-700">Total Coverage Score</div>
                <div className={`text-3xl font-bold ${getScoreColor(result.total_coverage_score)}`}>
                  {Math.round(result.total_coverage_score * 100)}%
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-600">
                  {result.question_results?.length || 0} questions analyzed
                </div>
                <div className="text-sm text-gray-600">
                  {result.uncovered_questions?.length || 0} uncovered
                </div>
              </div>
            </div>
          </div>

          {/* Question Results */}
          {result.question_results && result.question_results.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Question Coverage Results</h4>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {result.question_results.map((qr, i) => {
                  const status = getCoverageStatus(qr.coverage_score);
                  const StatusIcon = status.icon;
                  return (
                    <div
                      key={i}
                      className={`p-3 rounded-lg border ${
                        qr.is_covered ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="text-sm font-medium text-gray-800 mb-1">
                            {qr.question}
                          </div>
                          <div className="text-xs text-gray-500">
                            Best matching block: {qr.best_matching_block_id || 'N/A'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 ml-4">
                          <span className={`text-sm font-bold ${getScoreColor(qr.coverage_score)}`}>
                            {Math.round(qr.coverage_score * 100)}%
                          </span>
                          <StatusIcon className={`w-4 h-4 ${status.color}`} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Uncovered Questions */}
          {result.uncovered_questions && result.uncovered_questions.length > 0 && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <h4 className="text-sm font-medium text-red-700 mb-2 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Uncovered Questions (score &lt; 0.5)
              </h4>
              <ul className="space-y-1">
                {result.uncovered_questions.map((q, i) => (
                  <li key={i} className="text-sm text-red-600">• {q}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-end gap-3">
        {result && (
          <button
            onClick={() => setResult(null)}
            className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg"
          >
            <RefreshCw className="w-4 h-4" />
            Reset
          </button>
        )}
        
        <button
          onClick={analyzeCoverage}
          disabled={loading || !blocks?.length || testQuestions.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <BarChart3 className="w-4 h-4" />
              Analyze Coverage
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default CoverageReport;