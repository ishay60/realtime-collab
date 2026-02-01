import { describe, it, expect, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useDocumentStore } from '@/hooks/useDocumentStore';
import { ConnectionStatus } from '@realtime-collab/shared';

describe('useDocumentStore', () => {
  beforeEach(() => {
    // Reset store before each test
    act(() => {
      useDocumentStore.getState().reset();
    });
  });

  it('has correct initial state', () => {
    const { result } = renderHook(() => useDocumentStore());

    expect(result.current.documentId).toBeNull();
    expect(result.current.title).toBe('');
    expect(result.current.icon).toBeNull();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isSaving).toBe(false);
    expect(result.current.collaborators).toEqual([]);
  });

  it('sets document ID', () => {
    const { result } = renderHook(() => useDocumentStore());

    act(() => {
      result.current.setDocumentId('doc-123');
    });

    expect(result.current.documentId).toBe('doc-123');
  });

  it('sets title', () => {
    const { result } = renderHook(() => useDocumentStore());

    act(() => {
      result.current.setTitle('My Document');
    });

    expect(result.current.title).toBe('My Document');
  });

  it('sets icon', () => {
    const { result } = renderHook(() => useDocumentStore());

    act(() => {
      result.current.setIcon('emoji-123');
    });

    expect(result.current.icon).toBe('emoji-123');
  });

  it('sets loading state', () => {
    const { result } = renderHook(() => useDocumentStore());

    act(() => {
      result.current.setLoading(true);
    });

    expect(result.current.isLoading).toBe(true);

    act(() => {
      result.current.setLoading(false);
    });

    expect(result.current.isLoading).toBe(false);
  });

  it('sets saving state', () => {
    const { result } = renderHook(() => useDocumentStore());

    act(() => {
      result.current.setSaving(true);
    });

    expect(result.current.isSaving).toBe(true);
  });

  it('sets last saved date', () => {
    const { result } = renderHook(() => useDocumentStore());
    const now = new Date();

    act(() => {
      result.current.setLastSaved(now);
    });

    expect(result.current.lastSaved).toEqual(now);
  });

  it('sets connection status', () => {
    const { result } = renderHook(() => useDocumentStore());

    act(() => {
      result.current.setConnectionStatus(ConnectionStatus.CONNECTED);
    });

    expect(result.current.connectionStatus).toBe(ConnectionStatus.CONNECTED);
  });

  it('sets collaborators', () => {
    const { result } = renderHook(() => useDocumentStore());
    const collaborators = [
      {
        user: { id: '1', email: 'test@test.com', name: 'Test User', color: '#ff0000' },
        cursor: null,
        lastSeen: Date.now(),
      },
    ];

    act(() => {
      result.current.setCollaborators(collaborators);
    });

    expect(result.current.collaborators).toEqual(collaborators);
  });

  it('resets to initial state', () => {
    const { result } = renderHook(() => useDocumentStore());

    // Set various states
    act(() => {
      result.current.setDocumentId('doc-123');
      result.current.setTitle('Test');
      result.current.setLoading(true);
    });

    expect(result.current.documentId).toBe('doc-123');
    expect(result.current.title).toBe('Test');
    expect(result.current.isLoading).toBe(true);

    // Reset
    act(() => {
      result.current.reset();
    });

    expect(result.current.documentId).toBeNull();
    expect(result.current.title).toBe('');
    expect(result.current.isLoading).toBe(false);
  });
});
