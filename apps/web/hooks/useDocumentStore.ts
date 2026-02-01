'use client';

import { create } from 'zustand';
import type { ConnectionStatus, UserPresence } from '@realtime-collab/shared';

interface DocumentState {
  documentId: string | null;
  title: string;
  icon: string | null;
  isLoading: boolean;
  isSaving: boolean;
  lastSaved: Date | null;
  connectionStatus: ConnectionStatus | null;
  collaborators: UserPresence[];

  // Actions
  setDocumentId: (id: string | null) => void;
  setTitle: (title: string) => void;
  setIcon: (icon: string | null) => void;
  setLoading: (loading: boolean) => void;
  setSaving: (saving: boolean) => void;
  setLastSaved: (date: Date) => void;
  setConnectionStatus: (status: ConnectionStatus) => void;
  setCollaborators: (collaborators: UserPresence[]) => void;
  reset: () => void;
}

const initialState = {
  documentId: null,
  title: '',
  icon: null,
  isLoading: false,
  isSaving: false,
  lastSaved: null,
  connectionStatus: null,
  collaborators: [],
};

export const useDocumentStore = create<DocumentState>((set) => ({
  ...initialState,

  setDocumentId: (documentId) => set({ documentId }),
  setTitle: (title) => set({ title }),
  setIcon: (icon) => set({ icon }),
  setLoading: (isLoading) => set({ isLoading }),
  setSaving: (isSaving) => set({ isSaving }),
  setLastSaved: (lastSaved) => set({ lastSaved }),
  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
  setCollaborators: (collaborators) => set({ collaborators }),
  reset: () => set(initialState),
}));
