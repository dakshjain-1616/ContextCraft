import React from 'react';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import Block from './Block';
import { Plus } from 'lucide-react';

const Canvas = ({ 
  blocks, 
  onDragEnd, 
  onUpdateBlock, 
  onDeleteBlock, 
  onEditBlock,
  onAddBlock,
  tokenData,
  compressedBlocks = {},
}) => {
  const handleDragEnd = (result) => {
    if (!result.destination) return;
    onDragEnd(result.source.index, result.destination.index);
  };

  const getBlockTokens = (blockId) => {
    if (!tokenData || !tokenData.blocks) return 0;
    const blockData = tokenData.blocks.find(b => b.id === blockId);
    return blockData ? blockData.tokens : 0;
  };

  return (
    <div className="flex-1 bg-gray-50 rounded-lg border border-gray-200 overflow-hidden flex flex-col">
      {/* Canvas Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">Context Canvas</h2>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">
            {blocks.length} block{blocks.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Canvas Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {blocks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-400">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <Plus size={24} />
            </div>
            <p className="text-lg font-medium">Your canvas is empty</p>
            <p className="text-sm">Add blocks from the library to get started</p>
          </div>
        ) : (
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="canvas-blocks">
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`min-h-[200px] ${snapshot.isDraggingOver ? 'bg-primary-50 rounded-lg' : ''}`}
                >
                  {blocks
                    .sort((a, b) => a.order - b.order)
                    .map((block, index) => (
                      <Block
                        key={block.id}
                        block={block}
                        index={index}
                        onUpdate={onUpdateBlock}
                        onDelete={onDeleteBlock}
                        onEdit={onEditBlock}
                        tokenCount={getBlockTokens(block.id)}
                        isCompressed={compressedBlocks[block.id]}
                      />
                    ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        )}
      </div>

      {/* Quick Add Buttons */}
      <div className="bg-white border-t border-gray-200 px-4 py-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-sm text-gray-500 mr-2">Quick add:</span>
          {['system', 'user', 'assistant', 'context', 'instruction', 'code'].map((type) => (
            <button
              key={type}
              onClick={() => onAddBlock(type)}
              className="px-3 py-1.5 text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md transition-colors whitespace-nowrap capitalize"
            >
              + {type}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Canvas;