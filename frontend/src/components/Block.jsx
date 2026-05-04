import React, { useState } from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { 
  GripVertical, 
  Trash2, 
  Edit2, 
  Maximize2, 
  Minimize2,
  Bot,
  User,
  Settings,
  FileText,
  Lightbulb,
  Code,
  MessageSquare,
  Terminal
} from 'lucide-react';

const BLOCK_ICONS = {
  system: Settings,
  user: User,
  assistant: Bot,
  context: FileText,
  instruction: Lightbulb,
  example: MessageSquare,
  code: Code,
  output: Terminal,
};

const BLOCK_COLORS = {
  system: 'border-purple-400 bg-purple-50',
  user: 'border-blue-400 bg-blue-50',
  assistant: 'border-green-400 bg-green-50',
  context: 'border-amber-400 bg-amber-50',
  instruction: 'border-red-400 bg-red-50',
  example: 'border-pink-400 bg-pink-50',
  code: 'border-indigo-400 bg-indigo-50',
  output: 'border-teal-400 bg-teal-50',
};

const Block = ({ 
  block, 
  index, 
  onUpdate, 
  onDelete, 
  onEdit,
  tokenCount,
  isCompressed,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editLabel, setEditLabel] = useState(block.label || '');

  const Icon = BLOCK_ICONS[block.type] || MessageSquare;
  const colorClass = BLOCK_COLORS[block.type] || 'border-gray-400 bg-gray-50';

  const handleLabelSave = () => {
    onUpdate(block.id, { label: editLabel });
    setIsEditing(false);
  };

  const handleContentChange = (e) => {
    onUpdate(block.id, { content: e.target.value });
  };

  return (
    <Draggable draggableId={block.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`
            relative rounded-lg border-2 p-4 mb-3 transition-all duration-200
            ${colorClass}
            ${snapshot.isDragging ? 'shadow-xl rotate-1 scale-105 z-50' : 'shadow-sm hover:shadow-md'}
            ${isCompressed ? 'ring-2 ring-green-400 ring-opacity-50' : ''}
          `}
        >
          {/* Drag Handle */}
          <div 
            {...provided.dragHandleProps}
            className="absolute left-2 top-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600"
          >
            <GripVertical size={20} />
          </div>

          {/* Header */}
          <div className="flex items-center justify-between ml-6 mb-2">
            <div className="flex items-center gap-2">
              <Icon size={16} className="text-gray-600" />
              {isEditing ? (
                <input
                  type="text"
                  value={editLabel}
                  onChange={(e) => setEditLabel(e.target.value)}
                  onBlur={handleLabelSave}
                  onKeyDown={(e) => e.key === 'Enter' && handleLabelSave()}
                  className="text-sm font-medium px-2 py-1 border rounded focus:outline-none focus:ring-2 focus:ring-primary-400"
                  autoFocus
                />
              ) : (
                <span 
                  className="text-sm font-medium text-gray-700 cursor-pointer hover:text-primary-600"
                  onClick={() => setIsEditing(true)}
                >
                  {block.label || `${block.type} Block`}
                </span>
              )}
              <span className="text-xs text-gray-400 uppercase">{block.type}</span>
            </div>

            <div className="flex items-center gap-1">
              {/* Token count badge */}
              {tokenCount > 0 && (
                <span className="text-xs bg-white px-2 py-0.5 rounded-full text-gray-600 border">
                  {tokenCount.toLocaleString()} tokens
                </span>
              )}
              
              {/* Compressed indicator */}
              {isCompressed && (
                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                  Compressed
                </span>
              )}

              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1 hover:bg-white/50 rounded text-gray-500"
                title={isExpanded ? 'Collapse' : 'Expand'}
              >
                {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>

              <button
                onClick={() => onEdit(block)}
                className="p-1 hover:bg-white/50 rounded text-gray-500"
                title="Edit in full editor"
              >
                <Edit2 size={14} />
              </button>

              <button
                onClick={() => onDelete(block.id)}
                className="p-1 hover:bg-red-100 rounded text-gray-500 hover:text-red-600"
                title="Delete block"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>

          {/* Content */}
          {isExpanded && (
            <div className="ml-6">
              <textarea
                value={block.content}
                onChange={handleContentChange}
                placeholder={`Enter ${block.type} content...`}
                className="w-full min-h-[80px] p-2 text-sm border rounded-md resize-y focus:outline-none focus:ring-2 focus:ring-primary-400 bg-white/80"
                rows={Math.min(10, block.content.split('\n').length + 2)}
              />
              
              {/* Metadata footer */}
              <div className="flex items-center justify-between mt-2 text-xs text-gray-400">
                <span>
                  {block.content.length.toLocaleString()} chars
                </span>
                {block.original_length && (
                  <span className="text-green-600">
                    Saved {Math.round((1 - block.compressed_length / block.original_length) * 100)}%
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </Draggable>
  );
};

export default Block;