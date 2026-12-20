import { useEffect, useRef, useState } from 'react';
import type { AgentState, OfficeLog, SocialPost, SocialStatus, TaskItem } from '../types';

interface OfficeSocketState {
  connected: boolean;
  isBusy: boolean;
  geminiConfigured: boolean;
  openaiConfigured: boolean;
  externalProvider: string | null;
  agents: AgentState[];
  logs: OfficeLog[];
  posts: SocialPost[];
  tasks: TaskItem[];
  socialStatus: SocialStatus;
}

const DEFAULT_SOCIAL_STATUS: SocialStatus = {
  instagram: { configured: false, mode: 'simulation' },
  tiktok: { configured: false, mode: 'simulation' }
};

export function useOfficeSocket() {
  const [state, setState] = useState<OfficeSocketState>({
    connected: false,
    isBusy: false,
    geminiConfigured: false,
    openaiConfigured: false,
    externalProvider: null,
    agents: [],
    logs: [],
    posts: [],
    tasks: [],
    socialStatus: DEFAULT_SOCIAL_STATUS
  });

  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let alive = true;
    let reconnectTimer: number | undefined;

    function connect() {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!alive) return;
        setState((prev) => ({ ...prev, connected: true }));
      };

      ws.onclose = () => {
        if (!alive) return;
        setState((prev) => ({ ...prev, connected: false }));
        reconnectTimer = window.setTimeout(connect, 2000);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          const { type, payload } = msg;

          if (type === 'office:init') {
            setState((prev) => ({
              ...prev,
              isBusy: Boolean(payload.isBusy),
              geminiConfigured: Boolean(payload.geminiConfigured),
              openaiConfigured: Boolean(payload.openaiConfigured),
              externalProvider: payload.externalProvider || null,
              agents: payload.agents || [],
              logs: payload.logs || [],
              posts: payload.posts || [],
              tasks: payload.tasks || [],
              socialStatus: payload.socialStatus || DEFAULT_SOCIAL_STATUS
            }));
          } else if (type === 'agent:update') {
            setState((prev) => ({
              ...prev,
              agents: prev.agents.map((a) => (a.id === payload.id ? payload : a))
            }));
          } else if (type === 'office:log') {
            setState((prev) => ({
              ...prev,
              logs: [payload, ...prev.logs].slice(0, 80)
            }));
          } else if (type === 'task:update') {
            setState((prev) => {
              const exists = prev.tasks.some((t) => t.id === payload.id);
              const nextTasks = exists
                ? prev.tasks.map((t) => (t.id === payload.id ? payload : t))
                : [payload, ...prev.tasks];
              return {
                ...prev,
                isBusy: payload.status === 'running',
                tasks: nextTasks.slice(0, 15)
              };
            });
          } else if (type === 'social:post_created') {
            setState((prev) => ({
              ...prev,
              posts: [payload, ...prev.posts]
            }));
          } else if (type === 'social:post_updated') {
            setState((prev) => ({
              ...prev,
              posts: prev.posts.map((p) => (p.id === payload.id ? payload : p))
            }));
          }
        } catch {
          // Ignorar mensajes malformados
        }
      };
    }

    connect();

    return () => {
      alive = false;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, []);

  const sendRequest = async (message: string) => {
    const res = await fetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message })
    });
    return res.json();
  };

  const publishPost = async (postId: string) => {
    const res = await fetch(`/api/social/posts/${postId}/publish`, {
      method: 'POST'
    });
    return res.json();
  };

  const updatePost = async (postId: string, updates: Partial<SocialPost>) => {
    const res = await fetch(`/api/social/posts/${postId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    return res.json();
  };

  return {
    ...state,
    sendRequest,
    publishPost,
    updatePost
  };
}
