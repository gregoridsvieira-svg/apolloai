'use client';

import { useState, useCallback } from 'react';

interface Message {
  role: string;
  content: string | any[];
}

interface ChatError {
  message: string;
}

interface UseChatReturn {
  response: string | null;
  fullResponse: any | null;
  isLoading: boolean;
  error: ChatError | null;
  sendMessage: (messages: Message[], parameters?: Record<string, any>) => void;
}

export function useChat(
  provider: string,
  model: string,
  streaming: boolean = false
): UseChatReturn {
  const [response, setResponse] = useState<string | null>(null);
  const [fullResponse, setFullResponse] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<ChatError | null>(null);

  const sendMessage = useCallback(
    async (messages: Message[], parameters?: Record<string, any>) => {
      setIsLoading(true);
      setError(null);
      setResponse(null);
      setFullResponse(null);

      try {
        if (streaming) {
          const res = await fetch('/api/ai/chat-completion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider, model, messages, stream: true, parameters }),
          });

          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || `Request failed: ${res.status}`);
          }

          const reader = res.body?.getReader();
          const decoder = new TextDecoder();
          let accumulated = '';
          const chunks: any[] = [];

          if (reader) {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;

              const text = decoder.decode(value, { stream: true });
              const lines = text.split('\n');

              for (const line of lines) {
                if (line.startsWith('data: ')) {
                  const data = line.slice(6).trim();
                  if (!data) continue;
                  try {
                    const parsed = JSON.parse(data);
                    if (parsed.type === 'chunk' && parsed.chunk) {
                      chunks.push(parsed.chunk);
                      const content = parsed.chunk.choices?.[0]?.delta?.content || '';
                      accumulated += content;
                      setResponse(accumulated);
                    } else if (parsed.type === 'error') {
                      throw new Error(parsed.error || 'Streaming error');
                    }
                  } catch (parseErr) {
                    // skip malformed lines
                  }
                }
              }
            }
          }

          setFullResponse(chunks);
        } else {
          const res = await fetch('/api/ai/chat-completion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider, model, messages, stream: false, parameters }),
          });

          const data = await res.json();

          if (!res.ok || data.error) {
            throw new Error(data.error || `Request failed: ${res.status}`);
          }

          const content = data.choices?.[0]?.message?.content || '';
          setResponse(content);
          setFullResponse(data);
        }
      } catch (err: any) {
        setError({ message: err.message || 'An error occurred' });
      } finally {
        setIsLoading(false);
      }
    },
    [provider, model, streaming]
  );

  return { response, fullResponse, isLoading, error, sendMessage };
}
