import React, { useState, useEffect } from 'react';
import { Library, Plus, Search, Tag, Star, Trash2, Edit2 } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const BLOCK_TYPE_COLORS = {
  system: 'bg-blue-100 text-blue-700 border-blue-200',
  user: 'bg-green-100 text-green-700 border-green-200',
  assistant: 'bg-purple-100 text-purple-700 border-purple-200',
  context: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  instruction: 'bg-orange-100 text-orange-700 border-orange-200',
  example: 'bg-pink-100 text-pink-700 border-pink-200',
  code: 'bg-gray-100 text-gray-700 border-gray-200',
  output: 'bg-teal-100 text-teal-700 border-teal-200'
};

function BlockLibrary({ onInsertBlock, onClose }) {
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingBlock, setEditingBlock] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    block_type: 'system',
    content_template: '',
    tags: '',
    variables: ''
  });

  useEffect(() => {
    fetchBlocks();
  }, []);

  const fetchBlocks = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/api/library`);
      setBlocks(response.data.blocks);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddBlock = async () => {
    try {
      await axios.post(`${API_BASE_URL}/api/library`, {
        name: formData.name,
        description: formData.description,
        block_type: formData.block_type,
        content_template: formData.content_template,
        tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean),
        variables: formData.variables.split(',').map(v => v.trim()).filter(Boolean)
      });

      setFormData({
        name: '',
        description: '',
        block_type: 'system',
        content_template: '',
        tags: '',
        variables: ''
      });
      setShowAddForm(false);
      fetchBlocks();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteBlock = async (blockId) => {
    if (!confirm('Delete this block from the library?')) return;

    try {
      await axios.delete(`${API_BASE_URL}/api/library/${blockId}`);
      fetchBlocks();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleInsert = async (block) => {
    // Increment usage count
    try {
      await axios.post(`${API_BASE_URL}/api/library/use/${block.id}`);
    } catch (e) {
      // Non-critical error
    }

    onInsertBlock?.({
      type: block.block_type,
      content: block.content_template,
      label: block.name
    });
  };

  // Get all unique tags
  const allTags = [...new Set(blocks.flatMap(b => b.tags || []))];

  // Filter blocks
  const filteredBlocks = blocks.filter(block => {
    const matchesSearch = 
      block.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      block.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      block.content_template.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTag = !selectedTag || (block.tags || []).includes(selectedTag);
    
    return matchesSearch && matchesTag;
  });

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
          <Library className="w-5 h-5 text-blue-500" />
          Block Library
        </h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
      </div>

      {/* Search and Filter */}
      <div className="flex gap-3 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search blocks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          Add Block
        </button>
      </div>

      {/* Tags */}
      {allTags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          <button
            onClick={() => setSelectedTag(null)}
            className={`px-3 py-1 rounded-full text-xs ${
              !selectedTag ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            All
          </button>
          {allTags.map(tag => (
            <button
              key={tag}
              onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
              className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs ${
                selectedTag === tag ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <Tag className="w-3 h-3" />
              {tag}
            </button>
          ))}
        </div>
      )}

      {/* Add Block Form */}
      {showAddForm && (
        <div className="mb-4 p-4 bg-gray-50 rounded-lg space-y-3">
          <input
            type="text"
            placeholder="Block name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Description (optional)"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <select
            value={formData.block_type}
            onChange={(e) => setFormData({ ...formData, block_type: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="system">System</option>
            <option value="user">User</option>
            <option value="assistant">Assistant</option>
            <option value="context">Context</option>
            <option value="instruction">Instruction</option>
            <option value="example">Example</option>
            <option value="code">Code</option>
            <option value="output">Output</option>
          </select>
          <textarea
            placeholder="Content template"
            value={formData.content_template}
            onChange={(e) => setFormData({ ...formData, content_template: e.target.value })}
            rows={4}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Tags (comma separated)"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Variables (comma separated, e.g., {{name}}, {{task}})"
            value={formData.variables}
            onChange={(e) => setFormData({ ...formData, variables: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button
              onClick={handleAddBlock}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
            >
              Save Block
            </button>
            <button
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Blocks List */}
      <div className="space-y-2">
        {loading ? (
          <div className="text-center py-8 text-gray-500">Loading...</div>
        ) : filteredBlocks.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {searchQuery || selectedTag ? 'No blocks match your search' : 'No blocks in library yet'}
          </div>
        ) : (
          filteredBlocks.map((block) => (
            <div
              key={block.id}
              className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs px-2 py-0.5 rounded border ${
                      BLOCK_TYPE_COLORS[block.block_type] || BLOCK_TYPE_COLORS.system
                    }`}>
                      {block.block_type}
                    </span>
                    <span className="font-medium text-gray-800">{block.name}</span>
                    {block.usage_count > 0 && (
                      <span className="flex items-center gap-1 text-xs text-gray-500">
                        <Star className="w-3 h-3" />
                        {block.usage_count}
                      </span>
                    )}
                  </div>
                  {block.description && (
                    <div className="text-sm text-gray-600 mb-2">{block.description}</div>
                  )}
                  <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded mb-2 line-clamp-3">
                    {block.content_template}
                  </div>
                  {block.tags?.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {block.tags.map((tag, i) => (
                        <span key={i} className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-2 ml-4">
                  <button
                    onClick={() => handleInsert(block)}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    <Plus className="w-4 h-4" />
                    Insert
                  </button>
                  <button
                    onClick={() => handleDeleteBlock(block.id)}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default BlockLibrary;
