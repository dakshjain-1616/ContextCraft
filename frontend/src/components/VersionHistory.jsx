import React, { useState, useEffect } from 'react';
import { History, RotateCcw, GitCompare, X, Save, Tag } from 'lucide-react';
import { format } from 'date-fns';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function VersionHistory({ canvas, onRestore, onClose }) {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedVersions, setSelectedVersions] = useState([]);
  const [compareResult, setCompareResult] = useState(null);
  const [saveComment, setSaveComment] = useState('');
  const [saveTags, setSaveTags] = useState('');
  const [showSaveForm, setShowSaveForm] = useState(false);

  useEffect(() => {
    fetchVersions();
  }, [canvas.id]);

  const fetchVersions = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/api/versions/${canvas.id}`);
      setVersions(response.data.versions);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveVersion = async () => {
    try {
      await axios.post(`${API_BASE_URL}/api/versions/save`, {
        canvas,
        comment: saveComment,
        tags: saveTags.split(',').map(t => t.trim()).filter(Boolean)
      });
      setSaveComment('');
      setSaveTags('');
      setShowSaveForm(false);
      fetchVersions();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRestore = async (versionId) => {
    if (!confirm('Restore this version? Current changes will be lost.')) return;
    
    try {
      const response = await axios.post(`${API_BASE_URL}/api/versions/restore/${versionId}`);
      onRestore?.(response.data);
      onClose?.();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCompare = async () => {
    if (selectedVersions.length !== 2) return;
    
    try {
      const response = await axios.post(`${API_BASE_URL}/api/versions/compare`, {
        version_id_1: selectedVersions[0],
        version_id_2: selectedVersions[1],
        canvas_id: canvas.id
      });
      setCompareResult(response.data);
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleVersionSelection = (versionId) => {
    setSelectedVersions(prev => {
      if (prev.includes(versionId)) {
        return prev.filter(id => id !== versionId);
      }
      if (prev.length >= 2) {
        return [prev[1], versionId];
      }
      return [...prev, versionId];
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
          <History className="w-5 h-5 text-blue-500" />
          Version History
        </h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
      </div>

      {/* Save Current Version */}
      <div className="mb-4">
        {!showSaveForm ? (
          <button
            onClick={() => setShowSaveForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Save className="w-4 h-4" />
            Save Current Version
          </button>
        ) : (
          <div className="p-4 bg-gray-50 rounded-lg space-y-3">
            <input
              type="text"
              placeholder="Version comment (optional)"
              value={saveComment}
              onChange={(e) => setSaveComment(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Tags (comma separated)"
              value={saveTags}
              onChange={(e) => setSaveTags(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <button
                onClick={handleSaveVersion}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
              >
                Save
              </button>
              <button
                onClick={() => setShowSaveForm(false)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Compare Button */}
      {selectedVersions.length === 2 && (
        <div className="mb-4 p-3 bg-blue-50 rounded-lg flex items-center justify-between">
          <span className="text-sm text-blue-700">
            {selectedVersions.length} versions selected
          </span>
          <button
            onClick={handleCompare}
            className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
          >
            <GitCompare className="w-4 h-4" />
            Compare
          </button>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Compare Result */}
      {compareResult && (
        <div className="mb-4 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-gray-800">Comparison Result</h3>
            <button onClick={() => setCompareResult(null)} className="text-gray-400 hover:text-gray-600">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-3">
            <div className="text-sm">
              <div className="text-gray-500">Version {compareResult.version_1.version_number}</div>
              <div className="font-medium">{compareResult.version_1.name}</div>
            </div>
            <div className="text-sm">
              <div className="text-gray-500">Version {compareResult.version_2.version_number}</div>
              <div className="font-medium">{compareResult.version_2.name}</div>
            </div>
          </div>
          <div className="text-sm space-y-1">
            <div className="flex gap-4">
              <span className="text-green-600">+{compareResult.block_changes.added} added</span>
              <span className="text-red-600">-{compareResult.block_changes.removed} removed</span>
              <span className="text-yellow-600">~{compareResult.block_changes.modified} modified</span>
            </div>
            <div className="text-gray-600">
              Token difference: {compareResult.token_diff > 0 ? '+' : ''}{compareResult.token_diff}
            </div>
          </div>
        </div>
      )}

      {/* Versions List */}
      <div className="space-y-2">
        {loading ? (
          <div className="text-center py-8 text-gray-500">Loading...</div>
        ) : versions.length === 0 ? (
          <div className="text-center py-8 text-gray-500">No versions saved yet</div>
        ) : (
          versions.map((version) => (
            <div
              key={version.version_id}
              className={`p-4 border rounded-lg transition-colors ${
                selectedVersions.includes(version.version_id)
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={selectedVersions.includes(version.version_id)}
                    onChange={() => toggleVersionSelection(version.version_id)}
                    className="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-800">
                        v{version.version_number}: {version.name}
                      </span>
                      {version.tags?.map((tag, i) => (
                        <span key={i} className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                    {version.comment && (
                      <div className="text-sm text-gray-600 mt-1">{version.comment}</div>
                    )}
                    <div className="text-xs text-gray-400 mt-1">
                      {format(new Date(version.created_at), 'MMM d, yyyy HH:mm')}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleRestore(version.version_id)}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded-lg"
                >
                  <RotateCcw className="w-4 h-4" />
                  Restore
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default VersionHistory;
