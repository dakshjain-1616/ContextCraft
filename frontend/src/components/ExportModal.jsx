import React, { useState } from 'react';
import { Download, Copy, CheckCircle, Code, FileJson } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const EXPORT_FORMATS = [
  { id: 'openai', name: 'OpenAI API', icon: Code, description: 'Python code using OpenAI SDK' },
  { id: 'anthropic', name: 'Anthropic Claude', icon: Code, description: 'Python code using Anthropic SDK' },
  { id: 'langchain', name: 'LangChain', icon: Code, description: 'Python code using LangChain' },
  { id: 'json', name: 'JSON', icon: FileJson, description: 'Raw JSON format with messages' }
];

function ExportModal({ canvas, onClose }) {
  const [selectedFormat, setSelectedFormat] = useState('openai');
  const [includeMetadata, setIncludeMetadata] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/export`, {
        canvas,
        format: selectedFormat,
        include_metadata: includeMetadata
      });

      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Export failed');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (result?.code) {
      await navigator.clipboard.writeText(result.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    if (result?.code) {
      const blob = new Blob([result.code], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename || `export.${selectedFormat}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const getLanguageClass = () => {
    switch (result?.language) {
      case 'python':
        return 'language-python';
      case 'json':
        return 'language-json';
      default:
        return '';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
          <Download className="w-5 h-5 text-blue-500" />
          Export Canvas
        </h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
      </div>

      {/* Format Selection */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {EXPORT_FORMATS.map((format) => {
          const Icon = format.icon;
          return (
            <button
              key={format.id}
              onClick={() => {
                setSelectedFormat(format.id);
                setResult(null);
              }}
              className={`p-4 border rounded-lg text-left transition-colors ${
                selectedFormat === format.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-5 h-5 ${
                  selectedFormat === format.id ? 'text-blue-500' : 'text-gray-400'
                }`} />
                <div>
                  <div className={`font-medium ${
                    selectedFormat === format.id ? 'text-blue-700' : 'text-gray-700'
                  }`}>
                    {format.name}
                  </div>
                  <div className="text-xs text-gray-500">{format.description}</div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Options */}
      <div className="mb-4">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={includeMetadata}
            onChange={(e) => setIncludeMetadata(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm text-gray-700">Include metadata comments</span>
        </label>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm text-gray-600">
              <span className="font-medium">{result.filename}</span>
              <span className="text-gray-400 mx-2">•</span>
              <span>{result.language}</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                {copied ? (
                  <>
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy
                  </>
                )}
              </button>
              <button
                onClick={handleDownload}
                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 text-white hover:bg-blue-700 rounded-lg"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
            </div>
          </div>
          <pre className={`bg-gray-900 text-gray-100 rounded-lg p-4 overflow-x-auto text-sm ${getLanguageClass()}`}>
            <code>{result.code}</code>
          </pre>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-end gap-3">
        {result && (
          <button
            onClick={() => setResult(null)}
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            Back
          </button>
        )}
        <button
          onClick={handleExport}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Exporting...
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              Export
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default ExportModal;
