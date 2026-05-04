import { useState, useCallback, useRef } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || '';

export const useLLMTest = () => {
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedContent, setStreamedContent] = useState('');
  const [streamStats, setStreamStats] = useState(null);
  const [error, setError] = useState(null);
  const abortControllerRef = useRef(null);

  const testLLM = useCallback(async (messages, options = {}) => {
    const {
      model = 'gemma2:2b',
      provider = 'ollama',
      temperature = 0.7,
      maxTokens = null,
      onChunk = null,
    } = options;

    setIsStreaming(true);
    setStreamedContent('');
    setStreamStats(null);
    setError(null);

    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch(`${API_BASE}/api/test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: messages,
          model: model,
          provider: provider,
          temperature: temperature,
          max_tokens: maxTokens,
          stream: true,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            
            if (data === '[DONE]') {
              setIsStreaming(false);
              return { content: fullContent, stats: streamStats };
            }

            try {
              const parsed = JSON.parse(data);
              
              if (parsed.error) {
                setError(parsed.error);
                setIsStreaming(false);
                return { error: parsed.error };
              }

              if (parsed.content) {
                fullContent += parsed.content;
                setStreamedContent(fullContent);
                if (onChunk) {
                  onChunk(parsed.content, fullContent);
                }
              }

              if (parsed.stats || parsed.usage) {
                setStreamStats(parsed.stats || parsed.usage);
              }

              if (parsed.done) {
                setIsStreaming(false);
                return { content: fullContent, stats: parsed.stats || parsed.usage };
              }
            } catch (e) {
              // Ignore parse errors for incomplete chunks
            }
          }
        }
      }

      setIsStreaming(false);
      return { content: fullContent, stats: streamStats };

    } catch (err) {
      if (err.name === 'AbortError') {
        setIsStreaming(false);
        return { content: streamedContent, aborted: true };
      }
      setError(err.message);
      setIsStreaming(false);
      return { error: err.message };
    }
  }, [streamStats, streamedContent]);

  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  const reset = useCallback(() => {
    setIsStreaming(false);
    setStreamedContent('');
    setStreamStats(null);
    setError(null);
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  return {
    testLLM,
    stopStreaming,
    isStreaming,
    streamedContent,
    streamStats,
    error,
    reset,
  };
};