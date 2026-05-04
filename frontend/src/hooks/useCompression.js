import { useState, useCallback } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '';

export const useCompression = () => {
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressionResult, setCompressionResult] = useState(null);
  const [error, setError] = useState(null);

  const compress = useCallback(async (content, options = {}) => {
    if (!content || !content.trim()) {
      setError('No content to compress');
      return null;
    }

    setIsCompressing(true);
    setError(null);
    setCompressionResult(null);

    try {
      const response = await axios.post(`${API_BASE}/api/compress`, {
        content: content,
        target_ratio: options.targetRatio || 0.5,
        preserve_structure: options.preserveStructure !== false,
        model: options.model || 'gemma2:2b',
      });

      setCompressionResult(response.data);
      return response.data;
    } catch (err) {
      const errorMsg = err.response?.data?.detail || err.message;
      setError(errorMsg);
      console.error('Compression error:', err);
      return null;
    } finally {
      setIsCompressing(false);
    }
  }, []);

  const checkCoverage = useCallback(async (original, compressed) => {
    if (!original || !compressed) {
      return null;
    }

    try {
      const response = await axios.post(`${API_BASE}/api/coverage`, {
        original: original,
        compressed: compressed,
        model: 'all-MiniLM-L6-v2',
      });

      return response.data;
    } catch (err) {
      console.error('Coverage check error:', err);
      return null;
    }
  }, []);

  const reset = useCallback(() => {
    setCompressionResult(null);
    setError(null);
    setIsCompressing(false);
  }, []);

  return {
    compress,
    checkCoverage,
    isCompressing,
    compressionResult,
    error,
    reset,
  };
};