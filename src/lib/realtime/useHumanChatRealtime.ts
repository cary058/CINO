"use client";

import { useEffect, useRef } from "react";

interface HumanChatRealtimeHandlers {
  onNewMessage: (chatId: string) => void;
  onAssignmentChange: () => void;
}

/** Subscribe to server events and fall back to short polling if SSE disconnects. */
export function useHumanChatRealtime({
  onNewMessage,
  onAssignmentChange,
}: HumanChatRealtimeHandlers) {
  const handlersRef = useRef({ onNewMessage, onAssignmentChange });
  handlersRef.current = { onNewMessage, onAssignmentChange };

  useEffect(() => {
    const source = new EventSource("/api/realtime");
    let fallbackTimer: number | undefined;

    const refreshAll = () => handlersRef.current.onAssignmentChange();
    const onNewMessage = (event: Event) => {
      try {
        const payload = JSON.parse((event as MessageEvent).data);
        if (typeof payload.chatId === "string") {
          handlersRef.current.onNewMessage(payload.chatId);
        }
      } catch (error) {
        console.error("Could not read realtime chat event:", error);
      }
    };

    const startFallback = () => {
      if (fallbackTimer !== undefined) return;
      fallbackTimer = window.setInterval(refreshAll, 4000);
    };
    const stopFallback = () => {
      if (fallbackTimer !== undefined) {
        window.clearInterval(fallbackTimer);
        fallbackTimer = undefined;
      }
    };

    source.addEventListener("new_human_message", onNewMessage);
    source.addEventListener("helper_assigned", refreshAll);
    source.addEventListener("new_assigned_chat", refreshAll);
    source.addEventListener("request_transferred", refreshAll);
    source.addEventListener("chat_closed", refreshAll);
    source.onopen = stopFallback;
    source.onerror = startFallback;

    return () => {
      stopFallback();
      source.close();
    };
  }, []);
}
