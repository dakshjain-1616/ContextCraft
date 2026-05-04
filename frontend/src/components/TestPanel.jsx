import React, { useState, useRef, useEffect } from 'react';
import { Play, Square, Bot, Server, AlertCircle, CheckCircle } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const PROVIDER_MODELS = {
  ollama: [
    { id: 'gemma2:2b', name: 'Gemma 2 2B' },
    { id: 'gemma2:4b', name: 'Gemma 2 4B' },
    { id: 'gemma2:9b', name: 'Gemma 2 9B' },
    { id: 'llama3.1:8b', name: 'Llama 3.1 8B' },
    { id: 'llama3.1:70b', name: 'Llama 3.1 70B' },
    { id: 'mistral:7b', name: 'Mistral 7B' },
    { id: 'phi3:mini', name: 'Phi-3 Mini' },
    { id: 'phi3:medium', name: 'Phi-3 Medium' }
  ],
  openrouter: [
    { id: 'openai/gpt-4o', name: 'GPT-4o' },
    { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini' },
    { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet' },
    { id: 'anthropic/claude-3-haiku', name: 'Claude 3 Haiku' },
    { id: 'meta-llama/llama-3.1-70b-instruct', name: 'Llama 3.1 70B' },
    { id: 'google/gemma-2-9b-it', name: 'Gemma 2 9B' }
  ]
};

function TestPanel({ blocks, onClose }) {
  const [provider, setProvider] = useState('ollama');
  const [model, setModel] = useState('gemma2:2b');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(1024);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState('');
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);
  const abortControllerRef = useRef(null);
  const responseEndRef = useRef(null);

  // Auto-scroll to bottom of response
  useEffect(() => {
    responseEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [response]);

  const formatMessages = () => {
    return blocks
      .filter(b => b.content.trim())
      .sort((a, b) => a.order - b.order)
      .map(block => {
        const roleMap = {
          system: 'system',
          user: 'user',
          assistant: 'assistant',
          context: 'system',
          instruction: 'system',
          example: 'user',
          code: 'user',
          output: 'assistant'
        };
        return {
          role: roleMap[block.type] || 'user',
          content: block.content
        };
      });
  };

  const handleTest = async () => {
    const messages = formatMessages();
    if (messages.length === 0) {
      setError('No messages to send. Add some blocks with content first.');
      return;
    }

    setLoading(true);
    setError(null);
    setResponse('');
    setStats(null);

    try {
      abortControllerRef.current = new AbortController();
      
      const response = await fetch(`${API_BASE_URL}/api/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages,
          model,
          provider,
          temperature,
          max_tokens: maxTokens,
          stream: true
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            
            if (data === '[DONE]') {
              setLoading(false);
              return;
            }

            try {
              const parsed = JSON.parse(data);
              
              if (parsed.error) {
                setError(parsed.error);
                setLoading(false);
                return;
              }
              
              if (parsed.content) {
                setResponse(prev => prev + parsed.content);
              }
              
              if (parsed.stats || parsed.usage) {
                setStats(parsed.stats || parsed.usage);
              }
              
              if (parsed.done) {
                setLoading(false);
              }
            } catch (e) {
              // Ignore parse errors for incomplete chunks
            }
          }
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Test failed');
      }
      setLoading(false);
    }
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
    setLoading(false);
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
          <Bot className="w-5 h-5 text-blue-500" />
          Test Prompt
        </h2>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 text-2xl"
        >
          ×
        </button>
      </div>

      {/* Provider Selection */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Provider
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setProvider('ollama');
                setModel('gemma2:2b');
              }}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg border ${
                provider === 'ollama'
                  ? 'bg-blue-50 border-blue-500 text-blue-700'
                  : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Server className="w-4 h-4" />
              Ollama
            </button>
            <button
              onClick={() => {
                setProvider('openrouter');
                setModel('openai/gpt-4o');
              }}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg border ${
                provider === 'openrouter'
                  ? 'bg-blue-50 border-blue-500 text-blue-700'
                  : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Bot className="w-4 h-4" />
              OpenRouter
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Model
          </label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            {PROVIDER_MODELS[provider].map(m => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Settings */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Temperature: {temperature}
          </label>
          <input
            type="range"
            min="0"
            max="2"
            step="0.1"
            value={temperature}
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Max Tokens
          </label>
          <input
            type="number"
            min="1"
            max="8192"
            value={maxTokens}
            onChange={(e) => setMaxTokens(parseInt(e.target.value))}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Message Preview */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Messages ({formatMessages().length})
        </label>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 max-h-32 overflow-y-auto">
          {formatMessages().map((msg, i) => (
            <div key={i} className="text-xs mb-1">
              <span className="font-medium text-gray-600">{msg.role}:</span>
              <span className="text-gray-500 ml-1 truncate">
                {msg.content.slice(0, 100)}{msg.content.length > 100 ? '...' : ''}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500" />
          <span className="text-sm text-red-700">{error}</span>
        </div>
      )}

      {/* Response */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-gray-700">Response</label>
          {stats && (
            <span className="text-xs text-gray-500">
              {stats.eval_count || stats.completion_tokens || 0} tokens generated
            </span>
          )}
        </div>
        <div className="bg-gray-900 text-gray-100 rounded-lg p-4 min-h-[200px] max-h-[400px] overflow-y-auto font-mono text-sm whitespace-pre-wrap">
          {response || (
            <span className="text-gray-500 italic">
              Response will appear here...
            </span>
          )}
          <div ref={responseEndRef} />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3">
        {loading ? (
          <button
            onClick={handleStop}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            <Square className="w-4 h-4" />
            Stop
          </button>
        ) : (
          <button
            onClick={handleTest}
            disabled={loading || blocks.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Play className="w-4 h-4" />
            Run Test
          </button>
        )}
      </div>
    </div>
  );
}

export default TestPanel;
