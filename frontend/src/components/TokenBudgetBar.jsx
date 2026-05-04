import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, Info } from 'lucide-react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '';

// Backend model limits (will be fetched from API)
const DEFAULT_MODEL_LIMITS = {
  'gemma4_e4b': 256000,
  'qwen3_8b': 32000,
  'deepseek_v4_flash': 1000000,
  'mistral_small_4': 128000,
  'gpt5': 128000,
  'claude_sonnet': 200000,
  // Fallback/Default
  'gpt-4': 8192,
  'default': 4096
};

// Model display names
const MODEL_DISPLAY_NAMES = {
  'gemma4_e4b': 'Gemma 4 E4B',
  'qwen3_8b': 'Qwen 3 8B',
  'deepseek_v4_flash': 'DeepSeek V4 Flash',
  'mistral_small_4': 'Mistral Small 4',
  'gpt5': 'GPT-5',
  'claude_sonnet': 'Claude Sonnet',
  'gpt-4': 'GPT-4',
  'default': 'Default'
};

function TokenBudgetBar({ 
  tokenCount, 
  model = 'gpt-4', 
  maxTokens: customMax,
  blockBreakdown = []
}) {
  const [modelLimits, setModelLimits] = useState(DEFAULT_MODEL_LIMITS);
  const [selectedModel, setSelectedModel] = useState('gpt5');
  
  // Fetch model limits from backend on mount
  useEffect(() => {
    const fetchModelLimits = async () => {
      try {
        const response = await axios.post(`${API_BASE}/api/tokenize`, {
          content: 'test',
          model: 'gpt-4'
        });
        if (response.data && response.data.model_limits) {
          setModelLimits(response.data.model_limits);
        }
      } catch (err) {
        console.warn('Failed to fetch model limits, using defaults:', err);
      }
    };
    fetchModelLimits();
  }, []);

  const maxTokens = customMax || modelLimits[selectedModel] || modelLimits['default'];
  const utilization = Math.min((tokenCount / maxTokens) * 100, 100);
  
  const getStatusColor = () => {
    if (utilization > 95) return 'bg-red-500';
    if (utilization > 80) return 'bg-yellow-500';
    if (utilization > 50) return 'bg-blue-500';
    return 'bg-green-500';
  };
  
  const getStatusIcon = () => {
    if (utilization > 95) return <AlertCircle className="w-4 h-4 text-red-500" />;
    if (utilization > 80) return <AlertCircle className="w-4 h-4 text-yellow-500" />;
    return <CheckCircle className="w-4 h-4 text-green-500" />;
  };
  
  const getStatusMessage = () => {
    if (utilization > 95) return 'Critical: Near token limit';
    if (utilization > 80) return 'Warning: High token usage';
    if (utilization > 50) return 'Good: Moderate token usage';
    return 'Excellent: Low token usage';
  };

  const getModelUtilization = (modelKey) => {
    const limit = modelLimits[modelKey] || modelLimits['default'];
    return Math.min((tokenCount / limit) * 100, 100);
  };

  const getModelColor = (percentage) => {
    if (percentage < 50) return 'bg-green-500 text-green-700 border-green-200';
    if (percentage < 80) return 'bg-yellow-500 text-yellow-700 border-yellow-200';
    return 'bg-red-500 text-red-700 border-red-200';
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-gray-800">Token Budget</h3>
          <span className="text-sm text-gray-500">({MODEL_DISPLAY_NAMES[selectedModel] || selectedModel})</span>
        </div>
        <div className="flex items-center gap-2">
          {getStatusIcon()}
          <span className={`text-sm font-medium ${
            utilization > 95 ? 'text-red-600' : 
            utilization > 80 ? 'text-yellow-600' : 
            'text-green-600'
          }`}>
            {getStatusMessage()}
          </span>
        </div>
      </div>
      
      {/* Progress Bar */}
      <div className="relative h-4 bg-gray-200 rounded-full overflow-hidden mb-2">
        <div 
          className={`absolute top-0 left-0 h-full transition-all duration-300 ${getStatusColor()}`}
          style={{ width: `${utilization}%` }}
        />
        
        {/* Threshold markers */}
        <div className="absolute top-0 left-[50%] w-0.5 h-full bg-white/50" title="50%" />
        <div className="absolute top-0 left-[80%] w-0.5 h-full bg-white/50" title="80%" />
      </div>
      
      {/* Stats */}
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-4">
          <span className="text-gray-600">
            <span className="font-semibold">{tokenCount.toLocaleString()}</span> tokens used
          </span>
          <span className="text-gray-400">|</span>
          <span className="text-gray-600">
            <span className="font-semibold">{maxTokens.toLocaleString()}</span> limit
          </span>
          <span className="text-gray-400">|</span>
          <span className="text-gray-600">
            <span className="font-semibold">{Math.round(utilization)}%</span> utilized
          </span>
        </div>
        <span className="text-gray-500">
          {(maxTokens - tokenCount).toLocaleString()} remaining
        </span>
      </div>
      
      {/* Multi-Model Pills */}
      <div className="mt-4 pt-3 border-t border-gray-200">
        <div className="flex items-center gap-1 mb-2 text-sm text-gray-600">
          <Info className="w-4 h-4" />
          <span className="font-medium">Model Limits:</span>
          <span className="text-xs text-gray-400 ml-1">(click to select)</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(modelLimits)
            .filter(([key]) => key !== 'default' && key !== 'gpt-4')
            .map(([modelKey, limit]) => {
              const pct = getModelUtilization(modelKey);
              const isSelected = selectedModel === modelKey;
              return (
                <button
                  key={modelKey}
                  onClick={() => setSelectedModel(modelKey)}
                  className={`px-2 py-1 text-xs rounded-full border transition-all ${
                    isSelected 
                      ? 'ring-2 ring-blue-500 ring-offset-1' 
                      : 'hover:opacity-80'
                  } ${
                    pct < 50 ? 'bg-green-100 text-green-700 border-green-200' :
                    pct < 80 ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                    'bg-red-100 text-red-700 border-red-200'
                  }`}
                  title={`${MODEL_DISPLAY_NAMES[modelKey] || modelKey}: ${limit.toLocaleString()} tokens`}
                >
                  <span className="font-medium">{MODEL_DISPLAY_NAMES[modelKey] || modelKey}</span>
                  <span className="ml-1 opacity-75">{Math.round(pct)}%</span>
                </button>
              );
            })}
        </div>
      </div>
      
      {/* Block Breakdown */}
      {blockBreakdown.length > 0 && (
        <div className="mt-4 pt-3 border-t border-gray-200">
          <div className="flex items-center gap-1 mb-2 text-sm text-gray-600">
            <Info className="w-4 h-4" />
            <span className="font-medium">Block Breakdown:</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {blockBreakdown.map((block) => (
              <div 
                key={block.block_id || block.id}
                className="flex items-center justify-between text-xs bg-gray-50 px-2 py-1 rounded"
              >
                <span className="text-gray-600 truncate" title={block.label}>
                  {block.block_type || block.type}: {block.label}
                </span>
                <span className="font-medium text-gray-800 ml-2">
                  {block.tokens.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default TokenBudgetBar;