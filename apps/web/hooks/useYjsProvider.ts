'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { IndexeddbPersistence } from 'y-indexeddb';
import { Awareness } from 'y-protocols/awareness';
import { ConnectionStatus, generateUserColor } from '@realtime-collab/shared';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001';

interface YjsProviderState {
  provider: WebsocketProvider | null;
  ydoc: Y.Doc | null;
  awareness: Awareness | null;
  status: ConnectionStatus;
  synced: boolean;
  offlineChanges: boolean;
}

// Generate a random user for demo purposes
function getLocalUser() {
  if (typeof window === 'undefined') return null;

  let user = localStorage.getItem('realtime-collab-user');
  if (!user) {
    const id = Math.random().toString(36).substring(2, 15);
    const names = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry'];
    const name = names[Math.floor(Math.random() * names.length)];
    const color = generateUserColor();
    user = JSON.stringify({ id, name, color });
    localStorage.setItem('realtime-collab-user', user);
  }
  return JSON.parse(user);
}

export function useYjsProvider(documentId: string): YjsProviderState {
  const [state, setState] = useState<YjsProviderState>({
    provider: null,
    ydoc: null,
    awareness: null,
    status: ConnectionStatus.CONNECTING,
    synced: false,
    offlineChanges: false,
  });

  const ydocRef = useRef<Y.Doc | null>(null);
  const providerRef = useRef<WebsocketProvider | null>(null);
  const persistenceRef = useRef<IndexeddbPersistence | null>(null);

  // Cleanup function
  const cleanup = useCallback(() => {
    if (providerRef.current) {
      providerRef.current.disconnect();
      providerRef.current.destroy();
      providerRef.current = null;
    }

    if (persistenceRef.current) {
      persistenceRef.current.destroy();
      persistenceRef.current = null;
    }

    if (ydocRef.current) {
      ydocRef.current.destroy();
      ydocRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!documentId) return;

    cleanup();

    // Create Yjs document
    const ydoc = new Y.Doc();
    ydocRef.current = ydoc;

    // Setup IndexedDB persistence for offline support
    const persistence = new IndexeddbPersistence(`doc-${documentId}`, ydoc);
    persistenceRef.current = persistence;

    persistence.on('synced', () => {
      setState((prev) => ({ ...prev, offlineChanges: false }));
    });

    // Setup WebSocket provider
    // y-websocket appends `/${documentId}` itself
    const provider = new WebsocketProvider(`${WS_URL}/ws`, documentId, ydoc, {
      connect: true,
      params: {},
      WebSocketPolyfill: undefined,
      resyncInterval: 5000,
      maxBackoffTime: 30000,
      disableBc: false,
    });
    providerRef.current = provider;

    const awareness = provider.awareness;

    // Set local user awareness
    const user = getLocalUser();
    if (user) {
      awareness.setLocalState({
        user,
        cursor: null,
      });
    }

    // Handle connection status
    provider.on('status', ({ status }: { status: string }) => {
      let connectionStatus: ConnectionStatus;

      switch (status) {
        case 'connecting':
          connectionStatus = ConnectionStatus.CONNECTING;
          break;
        case 'connected':
          connectionStatus = ConnectionStatus.CONNECTED;
          break;
        case 'disconnected':
          connectionStatus = ConnectionStatus.DISCONNECTED;
          break;
        default:
          connectionStatus = ConnectionStatus.ERROR;
      }

      setState((prev) => ({ ...prev, status: connectionStatus }));
    });

    provider.on('sync', (synced: boolean) => {
      setState((prev) => ({ ...prev, synced }));
    });

    // Track offline changes
    ydoc.on('update', (update: Uint8Array, origin: unknown) => {
      if (origin === 'local' && !provider.wsconnected) {
        setState((prev) => ({ ...prev, offlineChanges: true }));
      }
    });

    setState({
      provider,
      ydoc,
      awareness,
      status: ConnectionStatus.CONNECTING,
      synced: false,
      offlineChanges: false,
    });

    return cleanup;
  }, [documentId, cleanup]);

  return state;
}
