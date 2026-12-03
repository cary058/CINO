"use client";

import { useEffect, useRef } from "react";

interface HumanChatRealtimeHandlers {
  onNewMessage: (chatId: string) => void;
  onAssignmentChange: () => void;
  onPollMessages: () => void;
}

/** Subscribe to server events and fall back to short polling if SSE disconnects. */
export function useHumanChatRealtime({
  onNewMessage,
  onAssignmentChange,
  onPollMessages,
}: HumanChatRealtimeHandlers) {
  const handlersRef = useRef({ onNewMessage, onAssignmentChange, onPollMessages });
  handlersRef.current = { onNewMessage, onAssignmentChange, onPollMessages };

  useEffect(() => {
    const source = new EventSource("/api/realtime");
    // Render can serve the SSE connection and the POST request on different
    // instances. The in-memory event bus is local to one instance, so keep
    // checking the persisted chat even while the SSE connection is open.
    const messagePollTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        handlersRef.current.onPollMessages();
      }
    }, 2500);
    const assignmentPollTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        handlersRef.current.onAssignmentChange();
      }
    }, 8000);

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

    source.addEventListener("new_human_message", onNewMessage);
    source.addEventListener("helper_assigned", refreshAll);
    source.addEventListener("new_assigned_chat", refreshAll);
    source.addEventListener("request_transferred", refreshAll);
    source.addEventListener("chat_closed", refreshAll);

    return () => {
      window.clearInterval(messagePollTimer);
      window.clearInterval(assignmentPollTimer);
      source.close();
    };
  }, []);
}
