import { useCallback, useRef, useState } from 'react';
import { apiFetch } from '../api';

const PAGE_SIZE = 50;

/**
 * Custom hook to manage room messages with 50-item cursor pagination,
 * scroll-up fetching, scroll position preservation, and real-time appends.
 */
export function useRoomMessages() {
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const loadingRef = useRef(false);

  /**
   * Set initial message list when entering a room (typically last 50 messages)
   */
  const setInitialMessages = useCallback((initialList = []) => {
    setMessages(initialList);
    // If we received fewer than 50 messages, there are no older messages
    setHasMore(initialList.length >= PAGE_SIZE);
    setLoadingOlder(false);
    loadingRef.current = false;
  }, []);

  /**
   * Fetch older 50 messages when user scrolls up to the top
   */
  const fetchOlderMessages = useCallback(
    async (roomId, scrollerElement) => {
      if (!roomId || loadingRef.current || !hasMore) return;

      const oldestMessage = messages[0];
      if (!oldestMessage?.createdAt) return;

      loadingRef.current = true;
      setLoadingOlder(true);

      const prevScrollHeight = scrollerElement?.scrollHeight || 0;
      const prevScrollTop = scrollerElement?.scrollTop || 0;

      try {
        const query = new URLSearchParams({
          before: oldestMessage.createdAt,
          limit: String(PAGE_SIZE),
        });

        const data = await apiFetch(`/api/rooms/${roomId}/messages?${query.toString()}`);
        const olderList = data.messages || [];

        if (olderList.length > 0) {
          setMessages((current) => {
            const existingIds = new Set(current.map((m) => m.id));
            const uniqueOlder = olderList.filter((m) => !existingIds.has(m.id));
            return [...uniqueOlder, ...current];
          });

          // Restore scroll position after React updates the DOM
          requestAnimationFrame(() => {
            if (scrollerElement) {
              const newScrollHeight = scrollerElement.scrollHeight;
              scrollerElement.scrollTop = newScrollHeight - prevScrollHeight + prevScrollTop;
            }
          });
        }

        setHasMore(Boolean(data.hasMore));
      } catch (error) {
        console.error('Failed to load older messages:', error);
      } finally {
        setLoadingOlder(false);
        loadingRef.current = false;
      }
    },
    [hasMore, messages]
  );

  /**
   * Append a new message received via socket or optimistic send
   */
  const appendMessage = useCallback((newMessage) => {
    if (!newMessage) return;
    setMessages((current) => {
      if (current.some((m) => m.id === newMessage.id)) return current;
      return [...current, newMessage];
    });
  }, []);

  /**
   * Clear messages when leaving/switching room
   */
  const resetMessages = useCallback(() => {
    setMessages([]);
    setHasMore(true);
    setLoadingOlder(false);
    loadingRef.current = false;
  }, []);

  return {
    messages,
    hasMore,
    loadingOlder,
    setInitialMessages,
    fetchOlderMessages,
    appendMessage,
    resetMessages,
  };
}

