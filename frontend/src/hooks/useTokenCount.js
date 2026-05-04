import { useState, useCallback, useEffect, useRef } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '';
const DEBOUNCE_MS = 300;

export const useTokenCount = (blocks, model = 'gpt-4') => {
  const [tokenData, setTokenData] = useState({
    total_tokens: 0,
    max_tokens: 8192,
    utilization_percent: 0,
    blocks: [],
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const debounceRef = useRef(null);

  const fetchTokenCount = useCallback(async () => {
    if (!blocks || blocks.length === 0) {
      setTokenData({
        total_tokens: 0,
        max_tokens: 8192,
        utilization_percent: 0,
        blocks: [],
      });
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await axios.post(`${API_BASE}/api/tokenize/blocks`, {
        blocks: blocks.map(b => ({
          block_id: b.id,
          block_type: b.type,
          content: b.content,
        })),
        model: model,
      });

      setTokenData(response.data);
    } catch (err) {
      setError(err.message);
      console.error('Token count error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [blocks, model]);

  // Debounced token counting
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      fetchTokenCount();
    }, DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [blocks, model, fetchTokenCount]);

  // Get token count for a single block
  const getBlockTokens = useCallback((blockId) => {
    const blockData = tokenData.blocks.find(b => b.block_id === blockId || b.id === blockId);
    return blockData ? blockData.tokens : 0;
  }, [tokenData.blocks]);

  // Get utilization color
  const getUtilizationColor = useCallback(() => {
    const percent = tokenData.utilization_percent;
    if (percent < 50) return 'green';
    if (percent < 80) return 'yellow';
    return 'red';
  }, [tokenData.utilization_percent]);

  return {
    ...tokenData,
    isLoading,
    error,
    getBlockTokens,
    getUtilizationColor,
    refresh: fetchTokenCount,
  };
};