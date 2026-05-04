import React, { useState } from 'react';
import { Download, Copy, Check, FileCode, FileJson, AlertCircle } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const EXPORT_FORMATS = [
  {
    id: 'openai',
    name: 'OpenAI API',
    description: 'Python code using OpenAI SDK',
    icon: FileCode,
    language: 'python',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    description: 'Python code using Anthropic SDK',
    icon: FileCode,
    language: 'python',
  },
  {
    id: 'langchain',
    name: 'LangChain',
    description: 'Python code using LangChain',
    icon: FileCode,
    language: 'python',
  },
  {
    id: 'json',
    name: 'JSON',
    description: 'Raw JSON format with messages',
    icon: FileJson,
    language: 'json',
  },
];

function ExportPanel({ canvas, onClose }) {
  const [selectedFormat, setSelectedFormat] = useState('openai');
  const [includeMetadata, setIncludeMetadata] = useState(true);
  const [generatedCode, setGeneratedCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    if (!canvas || canvas.blocks.length === 0) {
      setError('No blocks to export');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/export`, {
        canvas: canvas,
        format: selectedFormat,
        include_metadata: includeMetadata,
      });

      setGeneratedCode(response.data.code);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Export failed');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleDownload = () => {
    const format = EXPORT_FORMATS.find(f => f.id === selectedFormat);
    const extension = format?.language === 'json' ? 'json' : 'py';
    const filename = `${canvas.name.toLowerCase().replace(/\s+/g, '_')}_${selectedFormat}.${extension}`;
    
    const blob = new Blob([generatedCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const selectedFormatInfo = EXPORT_FORMATS.find(f => f.id === selectedFormat);

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-6 max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
          <Download className="w-5 h-5 text-green-500" />
          Export Canvas
        </h2>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 text-2xl"
        >
          ×
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4 flex-1 overflow-hidden">
        {/* Left Panel - Options */}
        <div className="col-span-1 space-y-4 overflow-y-auto">
          {/* Format Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Export Format
            </label>
            <div className="space-y-2">
              {EXPORT_FORMATS.map(format => {
                const Icon = format.icon;
                return (
                  <button
                    key={format.id}
                    onClick={() => {
                      setSelectedFormat(format.id);
                      setGeneratedCode('');
                    }}
                    className={`w-full flex items-start gap-3 p-3 rounded-lg border text-left transition-colors ${
                      selectedFormat === format.id
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className={`w-5 h-5 flex-shrink-0 ${
                      selectedFormat === format.id ? 'text-green-600' : 'text-gray-400'
                    }`} />
                    <div>
                      <div className={`font-medium text-sm ${
                        selectedFormat === format.id ? 'text-green-800' : 'text-gray-800'
                      }`}>
                        {format.name}
                      </div>
                      <div className="text-xs text-gray-500">{format.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Options */}
          <div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={includeMetadata}
                onChange={(e) => {
                  setIncludeMetadata(e.target.checked);
                  setGeneratedCode('');
                }}
                className="rounded border-gray-300 text-green-600 focus:ring-green-500"
              />
              <span className="text-sm text-gray-700">Include metadata comments</span>
            </label>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={loading || canvas.blocks.length === 0}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <FileCode className="w-4 h-4" />
                Generate Code
              </>
            )}
          </button>

          {/* Error */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500" />
              <span className="text-sm text-red-700">{error}</span>
            </div>
          )}
        </div>

        {/* Right Panel - Preview */}
        <div className="col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-gray-700">
              Generated Code
            </label>
            {generatedCode && (
              <div className="flex gap-2">
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1 px-3 py-1 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-1 px-3 py-1 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded"
                >
                  <Download className="w-4 h-4" />
                  Download
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 bg-gray-900 rounded-lg overflow-hidden">
            {generatedCode ? (
              <pre className="w-full h-full p-4 text-sm font-mono text-gray-100 overflow-auto whitespace-pre">
                {generatedCode}
              </pre>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-500">
                <div className="text-center">
                  <FileCode className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>Click "Generate Code" to see the output</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ExportPanel;