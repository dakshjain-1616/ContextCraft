import React, { useState, useCallback, useEffect } from 'react';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import { 
  Plus, 
  Save, 
  Download, 
  Play, 
  Sparkles, 
  BarChart3, 
  History, 
  Library,
  Settings,
  Trash2,
  FilePlus
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

import Block from './components/Block';
import TokenBudgetBar from './components/TokenBudgetBar';
import CompressionPanel from './components/CompressionPanel';
import TestPanel from './components/TestPanel';
import CoverageReport from './components/CoverageReport';
import VersionHistory from './components/VersionHistory';
import ExportModal from './components/ExportModal';
import BlockLibrary from './components/BlockLibrary';

import { useCanvas } from './hooks/useCanvas';
import { useTokenCount } from './hooks/useTokenCount';

function App() {
  const {
    canvas,
    selectedBlockId,
    setSelectedBlockId,
    createBlock,
    updateBlock,
    deleteBlock,
    reorderBlocks,
    updateCanvas,
    getOrderedBlocks,
    getTotalContent,
    duplicateBlock,
    clearCanvas,
    loadCanvas
  } = useCanvas();

  const { tokenCount, maxTokens, utilizationPercent, countTokensForBlocks } = useTokenCount();

  const [showCompression, setShowCompression] = useState(false);
  const [showTestPanel, setShowTestPanel] = useState(false);
  const [showCoverage, setShowCoverage] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [compressionBlock, setCompressionBlock] = useState(null);

  // Update token count when blocks change
  useEffect(() => {
    const orderedBlocks = getOrderedBlocks();
    if (orderedBlocks.length > 0) {
      countTokensForBlocks(orderedBlocks, canvas.targetModel);
    }
  }, [canvas.blocks, canvas.targetModel]);

  const handleDragEnd = useCallback((result) => {
    if (!result.destination) return;
    reorderBlocks(result.source.index, result.destination.index);
  }, [reorderBlocks]);

  const handleCompressBlock = useCallback((block) => {
    setCompressionBlock(block);
    setShowCompression(true);
  }, []);

  const handleCompressed = useCallback((blockId, compressedContent, compressionData) => {
    updateBlock(blockId, {
      content: compressedContent,
      isCompressed: true,
      metadata: {
        compression: compressionData
      }
    });
    toast.success('Block compressed successfully');
    setShowCompression(false);
    setCompressionBlock(null);
  }, [updateBlock]);

  const handleInsertFromLibrary = useCallback((blockData) => {
    createBlock(blockData.type, blockData.content, blockData.label);
    toast.success('Block inserted from library');
    setShowLibrary(false);
  }, [createBlock]);

  const handleNewCanvas = useCallback(() => {
    if (confirm('Create a new canvas? Current work will be lost.')) {
      clearCanvas();
      toast.success('New canvas created');
    }
  }, [clearCanvas]);

  const handleExport = useCallback(() => {
    setShowExport(true);
  }, []);

  const handleSaveVersion = useCallback(() => {
    setShowVersions(true);
  }, []);

  const handleTest = useCallback(() => {
    const orderedBlocks = getOrderedBlocks();
    if (orderedBlocks.length === 0) {
      toast.error('Add some blocks first');
      return;
    }
    setShowTestPanel(true);
  }, [getOrderedBlocks]);

  const handleCoverage = useCallback(() => {
    const orderedBlocks = getOrderedBlocks();
    if (orderedBlocks.length === 0) {
      toast.error('Add some blocks first');
      return;
    }
    setShowCoverage(true);
  }, [getOrderedBlocks]);

  const orderedBlocks = getOrderedBlocks();

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <Toaster position="top-right" />
      
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-gray-800">ContextCraft</h1>
            <input
              type="text"
              value={canvas.name}
              onChange={(e) => updateCanvas({ name: e.target.value })}
              className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Canvas name..."
            />
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={handleNewCanvas}
              className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <FilePlus className="w-4 h-4" />
              New
            </button>
            
            <button
              onClick={() => setShowLibrary(true)}
              className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <Library className="w-4 h-4" />
              Library
            </button>
            
            <button
              onClick={handleSaveVersion}
              className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <Save className="w-4 h-4" />
              Versions
            </button>
            
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
            
            <div className="h-6 w-px bg-gray-300 mx-1" />
            
            <button
              onClick={handleCoverage}
              className="flex items-center gap-2 px-3 py-1.5 text-sm text-purple-600 hover:bg-purple-50 rounded-lg"
            >
              <BarChart3 className="w-4 h-4" />
              Coverage
            </button>
            
            <button
              onClick={handleTest}
              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-600 text-white hover:bg-blue-700 rounded-lg"
            >
              <Play className="w-4 h-4" />
              Test
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-4 flex gap-4">
        {/* Sidebar */}
        <aside className="w-64 flex-shrink-0 space-y-4">
          {/* Model Selection */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Target Model
            </label>
            <select
              value={canvas.targetModel}
              onChange={(e) => updateCanvas({ targetModel: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="gpt-4">GPT-4</option>
              <option value="gpt-4o">GPT-4o</option>
              <option value="gpt-4o-mini">GPT-4o Mini</option>
              <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
              <option value="claude-3-opus">Claude 3 Opus</option>
              <option value="claude-3-sonnet">Claude 3 Sonnet</option>
              <option value="claude-3-haiku">Claude 3 Haiku</option>
              <option value="claude-3-5-sonnet">Claude 3.5 Sonnet</option>
            </select>
          </div>

          {/* Quick Stats */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <h3 className="text-sm font-medium text-gray-700 mb-3">Canvas Stats</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Blocks:</span>
                <span className="font-medium">{canvas.blocks.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Tokens:</span>
                <span className="font-medium">{tokenCount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Limit:</span>
                <span className="font-medium">{maxTokens.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Add Block Buttons */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <h3 className="text-sm font-medium text-gray-700 mb-3">Add Block</h3>
            <div className="grid grid-cols-2 gap-2">
              {['system', 'user', 'assistant', 'context', 'instruction', 'example', 'code', 'output'].map((type) => (
                <button
                  key={type}
                  onClick={() => createBlock(type)}
                  className="px-3 py-2 text-xs font-medium bg-gray-50 hover:bg-gray-100 text-gray-700 rounded border border-gray-200 capitalize"
                >
                  + {type}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Canvas Area */}
        <div className="flex-1 flex flex-col gap-4">
          {/* Token Budget Bar */}
          <TokenBudgetBar
            tokenCount={tokenCount}
            model={canvas.targetModel}
            maxTokens={canvas.maxTokens}
            blockBreakdown={orderedBlocks.map(b => ({
              block_id: b.id,
              block_type: b.type,
              label: b.label,
              tokens: 0 // Will be populated by useTokenCount hook
            }))}
          />

          {/* Blocks Canvas */}
          <div className="flex-1 bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <DragDropContext onDragEnd={handleDragEnd}>
              <Droppable droppableId="canvas">
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`h-full overflow-y-auto p-4 ${
                      snapshot.isDraggingOver ? 'bg-blue-50' : ''
                    }`}
                  >
                    {orderedBlocks.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                          <Plus className="w-8 h-8" />
                        </div>
                        <p className="text-lg font-medium">Your canvas is empty</p>
                        <p className="text-sm">Add blocks to get started</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {orderedBlocks.map((block, index) => (
                          <Block
                            key={block.id}
                            block={block}
                            index={index}
                            isSelected={selectedBlockId === block.id}
                            onSelect={setSelectedBlockId}
                            onUpdate={updateBlock}
                            onDelete={deleteBlock}
                            onDuplicate={duplicateBlock}
                            onCompress={handleCompressBlock}
                            tokenCount={0}
                            isCompressing={false}
                          />
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </div>
                )}
              </Droppable>
            </DragDropContext>
          </div>
        </div>
      </main>

      {/* Modals */}
      {showCompression && compressionBlock && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <CompressionPanel
            block={compressionBlock}
            onCompressed={handleCompressed}
            onClose={() => {
              setShowCompression(false);
              setCompressionBlock(null);
            }}
          />
        </div>
      )}

      {showTestPanel && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <TestPanel
            blocks={orderedBlocks}
            onClose={() => setShowTestPanel(false)}
          />
        </div>
      )}

      {showCoverage && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <CoverageReport
            blocks={orderedBlocks}
            onClose={() => setShowCoverage(false)}
          />
        </div>
      )}

      {showVersions && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <VersionHistory
            canvas={canvas}
            onRestore={(restoredCanvas) => {
              loadCanvas(restoredCanvas);
              toast.success('Version restored');
            }}
            onClose={() => setShowVersions(false)}
          />
        </div>
      )}

      {showExport && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <ExportModal
            canvas={canvas}
            onClose={() => setShowExport(false)}
          />
        </div>
      )}

      {showLibrary && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <BlockLibrary
            onInsertBlock={handleInsertFromLibrary}
            onClose={() => setShowLibrary(false)}
          />
        </div>
      )}
    </div>
  );
}

export default App;
