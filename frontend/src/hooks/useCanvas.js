import { useState, useCallback, useEffect } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '';

export const useCanvas = (initialCanvas = null) => {
  const [canvas, setCanvas] = useState(initialCanvas || {
    id: `canvas_${Date.now()}`,
    name: 'Untitled Canvas',
    description: '',
    blocks: [],
    targetModel: 'gpt-4',
    maxTokens: 8192,
    version: 1,
  });
  
  const [selectedBlockId, setSelectedBlockId] = useState(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Add a new block
  const addBlock = useCallback((blockType, content = '', label = '') => {
    const newBlock = {
      id: `block_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: blockType,
      content: content,
      label: label || `${blockType} Block`,
      order: canvas.blocks.length,
      is_compressed: false,
      metadata: {},
    };

    setCanvas(prev => ({
      ...prev,
      blocks: [...prev.blocks, newBlock],
      updated_at: new Date().toISOString(),
    }));

    return newBlock;
  }, [canvas.blocks.length]);

  // Update a block
  const updateBlock = useCallback((blockId, updates) => {
    setCanvas(prev => ({
      ...prev,
      blocks: prev.blocks.map(block =>
        block.id === blockId ? { ...block, ...updates, updated_at: new Date().toISOString() } : block
      ),
      updated_at: new Date().toISOString(),
    }));
  }, []);

  // Remove a block
  const removeBlock = useCallback((blockId) => {
    setCanvas(prev => ({
      ...prev,
      blocks: prev.blocks.filter(block => block.id !== blockId),
      updated_at: new Date().toISOString(),
    }));
  }, []);

  // Reorder blocks
  const reorderBlocks = useCallback((startIndex, endIndex) => {
    setCanvas(prev => {
      const blocks = Array.from(prev.blocks);
      const [removed] = blocks.splice(startIndex, 1);
      blocks.splice(endIndex, 0, removed);
      
      // Update order property
      const reordered = blocks.map((block, index) => ({
        ...block,
        order: index,
      }));

      return {
        ...prev,
        blocks: reordered,
        updated_at: new Date().toISOString(),
      };
    });
  }, []);

  // Update canvas metadata
  const updateCanvasMeta = useCallback((updates) => {
    setCanvas(prev => ({
      ...prev,
      ...updates,
      updated_at: new Date().toISOString(),
    }));
  }, []);

  // Save version
  const saveVersion = useCallback(async (comment = '', tags = []) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await axios.post(`${API_BASE}/api/versions/save`, {
        canvas: canvas,
        comment: comment,
        tags: tags,
      });
      return response.data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [canvas]);

  // Load canvas from version
  const loadVersion = useCallback(async (versionId) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await axios.get(`${API_BASE}/api/versions/detail/${versionId}`);
      if (response.data && response.data.canvas) {
        setCanvas(response.data.canvas);
      }
      return response.data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Get total content
  const getTotalContent = useCallback(() => {
    return canvas.blocks
      .sort((a, b) => a.order - b.order)
      .map(block => block.content)
      .filter(content => content.trim())
      .join('\n\n');
  }, [canvas.blocks]);

  // Get ordered blocks
  const getOrderedBlocks = useCallback(() => {
    return [...canvas.blocks].sort((a, b) => a.order - b.order);
  }, [canvas.blocks]);

  // Duplicate a block
  const duplicateBlock = useCallback((blockId) => {
    const blockToDuplicate = canvas.blocks.find(b => b.id === blockId);
    if (!blockToDuplicate) return;
    
    const newBlock = {
      ...blockToDuplicate,
      id: `block_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      label: `${blockToDuplicate.label} (Copy)`,
      order: canvas.blocks.length,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setCanvas(prev => ({
      ...prev,
      blocks: [...prev.blocks, newBlock],
      updated_at: new Date().toISOString(),
    }));
  }, [canvas.blocks]);

  // Clear canvas
  const clearCanvas = useCallback(() => {
    setCanvas({
      id: `canvas_${Date.now()}`,
      name: 'Untitled Canvas',
      description: '',
      blocks: [],
      targetModel: 'gpt-4',
      maxTokens: 8192,
      version: 1,
    });
    setSelectedBlockId(null);
  }, []);

  // Load canvas
  const loadCanvas = useCallback((canvasData) => {
    setCanvas(canvasData);
    setSelectedBlockId(null);
  }, []);

  // Update canvas (wrapper for updateCanvasMeta)
  const updateCanvas = useCallback((updates) => {
    updateCanvasMeta(updates);
  }, [updateCanvasMeta]);

  // Create block (alias for addBlock)
  const createBlock = useCallback((type, content = '', label = '') => {
    return addBlock(type, content, label);
  }, [addBlock]);

  // Delete block (alias for removeBlock)
  const deleteBlock = useCallback((blockId) => {
    removeBlock(blockId);
    if (selectedBlockId === blockId) {
      setSelectedBlockId(null);
    }
  }, [removeBlock, selectedBlockId]);

  return {
    canvas,
    setCanvas,
    selectedBlockId,
    setSelectedBlockId,
    createBlock,
    addBlock,
    updateBlock,
    deleteBlock,
    removeBlock,
    reorderBlocks,
    updateCanvasMeta,
    updateCanvas,
    getOrderedBlocks,
    getTotalContent,
    duplicateBlock,
    clearCanvas,
    loadCanvas,
    saveVersion,
    loadVersion,
    isLoading,
    error,
  };
};