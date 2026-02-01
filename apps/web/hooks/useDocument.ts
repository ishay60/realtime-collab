'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface Document {
  id: string;
  title: string;
  icon?: string;
  parentId?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface UseDocumentOptions {
  documentId: string;
}

interface UseDocumentReturn {
  document: Document | null;
  loading: boolean;
  error: Error | null;
  updateDocument: (data: Partial<Pick<Document, 'title' | 'icon'>>) => Promise<void>;
  deleteDocument: () => Promise<void>;
  duplicateDocument: () => Promise<string | null>;
  moveDocument: (parentId: string | null) => Promise<void>;
}

export function useDocument({ documentId }: UseDocumentOptions): UseDocumentReturn {
  const router = useRouter();
  const [document, setDocument] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Fetch document
  useEffect(() => {
    if (!documentId) return;

    const fetchDocument = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/documents/${documentId}`);
        const data = await response.json();

        if (data.success) {
          setDocument(data.data);
        } else {
          throw new Error(data.error || 'Failed to fetch document');
        }
      } catch (err) {
        setError(err as Error);
      } finally {
        setLoading(false);
      }
    };

    fetchDocument();
  }, [documentId]);

  // Update document
  const updateDocument = useCallback(
    async (updates: Partial<Pick<Document, 'title' | 'icon'>>) => {
      try {
        const response = await fetch(`/api/documents/${documentId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updates),
        });

        const data = await response.json();

        if (data.success) {
          setDocument((prev) => (prev ? { ...prev, ...data.data } : null));
        } else {
          throw new Error(data.error || 'Failed to update document');
        }
      } catch (err) {
        setError(err as Error);
        throw err;
      }
    },
    [documentId]
  );

  // Delete document
  const deleteDocument = useCallback(async () => {
    try {
      await fetch(`/api/documents/${documentId}`, {
        method: 'DELETE',
      });
      router.push('/');
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }, [documentId, router]);

  // Duplicate document
  const duplicateDocument = useCallback(async (): Promise<string | null> => {
    try {
      const response = await fetch(`/api/documents/${documentId}/duplicate`, {
        method: 'POST',
      });

      const data = await response.json();

      if (data.success) {
        return data.data.id;
      } else {
        throw new Error(data.error || 'Failed to duplicate document');
      }
    } catch (err) {
      setError(err as Error);
      return null;
    }
  }, [documentId]);

  // Move document
  const moveDocument = useCallback(
    async (parentId: string | null) => {
      try {
        const response = await fetch(`/api/documents/${documentId}/move`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ parentId }),
        });

        const data = await response.json();

        if (data.success) {
          setDocument((prev) =>
            prev ? { ...prev, parentId: data.data.parentId } : null
          );
        } else {
          throw new Error(data.error || 'Failed to move document');
        }
      } catch (err) {
        setError(err as Error);
        throw err;
      }
    },
    [documentId]
  );

  return {
    document,
    loading,
    error,
    updateDocument,
    deleteDocument,
    duplicateDocument,
    moveDocument,
  };
}
