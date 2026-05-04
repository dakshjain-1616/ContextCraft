import React, { useState } from 'react';
import { Sparkles, Play, RotateCcw, CheckCircle, AlertCircle } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function CompressionPanel({ block, onCompressed, onClose }) {
  const [targetRatio, setTargetRatio] = useState(0.5);
  const [preserveStructure, setPreserveStructure] = useState(true);
  const [model, setModel] = useState('gemma2:2b');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleCompress = async () => {
    if (!block?.content?.trim()) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await axios.post(`${API_BASE_URL}/api/compress`, {
        content: block.content,
        target_ratio: targetRatio,
        preserve_structure: preserveStructure,
        model: model
      });
      
      setResult(response.data);
      
      // Call the callback with compressed content
      onCompressed?.(block.id, response.data.compressed, {
        originalTokens: response.data.original_tokens,
        compressedTokens: response.data.compressed_tokens,
        compressionRatio: response.data.compression_ratio,
        coherenceScore: response.data.coherence_score
      });
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Compression failed');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (result?.compressed) {
      onCompressed?.(block.id, result.compressed, {
        originalTokens: result.original_tokens,
        compressedTokens: result.compressed_tokens,
        compressionRatio: result.compression_ratio,
        coherenceScore: result.coherence_score
      });
      onClose?.();
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-6 max-w-2xl w-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-500" />
          Compress Block
        </h2>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600"
        >
          ×
        </button>
      </div>

      {/* Block Info */}
      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
        <div className="text-sm text-gray-600">
          <span className="font-medium">Block:</span> {block?.label || 'Untitled'}
        </div>
        <div className="text-sm text-gray-600">
          <span className="font-medium">Original length:</span>{' '}
          {block?.content?.length?.toLocaleString()} characters
        </div>
      </div>

      {/* Settings */}
      <div className="space-y-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Target Compression Ratio: {Math.round(targetRatio * 100)}%
          </label>
          <input
            type="range"
            min="0.1"
            max="0.9"
            step="0.1"
            value={targetRatio}
            onChange={(e) => setTargetRatio(parseFloat(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>10% (Aggressive)</span>
            <span>90% (Conservative)</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={preserveStructure}
              onChange={(e) => setPreserveStructure(e.target.checked)}
              className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
            />
            <span className="text-sm text-gray-700">Preserve structure</span>
          </label>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Model
          </label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
          >
            <option value="gemma2:2b">Gemma 2 2B (Fast)</option>
            <option value="gemma2:4b">Gemma 2 4B (Balanced)</option>
            <option value="gemma2:9b">Gemma 2 9B (Quality)</option>
            <option value="llama3.1:8b">Llama 3.1 8B</option>
          </select>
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
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span className="font-medium text-green-800">Compression Complete</span>
            </div>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Original:</span>
                <div className="font-semibold">{result.original_tokens.toLocaleString()} tokens</div>
              </div>
              <div>
                <span className="text-gray-600">Compressed:</span>
                <div className="font-semibold">{result.compressed_tokens.toLocaleString()} tokens</div>
              </div>
              <div>
                <span className="text-gray-600">Ratio:</span>
                <div className="font-semibold">{Math.round(result.compression_ratio * 100)}%</div>
              </div>
            </div>
            {result.coherence_score && (
              <div className="mt-2 text-sm">
                <span className="text-gray-600">Coherence Score:</span>{' '}
                <span className="font-semibold">{Math.round(result.coherence_score * 100)}%</span>
              </div>
            )}
          </div>

          {/* Before/After Comparison */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Original</h4>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm text-gray-600 max-h-40 overflow-y-auto">
                {result.original}
              </div>
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Compressed</h4>
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-sm text-gray-600 max-h-40 overflow-y-auto">
                {result.compressed}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-end gap-3">
        {result && (
          <button
            onClick={() => {
              setResult(null);
              setError(null);
            }}
            className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        )}
        
        {result ? (
          <button
            onClick={handleApply}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            <CheckCircle className="w-4 h-4" />
            Apply Compression
          </button>
        ) : (
          <button
            onClick={handleCompress}
            disabled={loading || !block?.content?.trim()}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Compressing...
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Compress
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

export default CompressionPanel;
