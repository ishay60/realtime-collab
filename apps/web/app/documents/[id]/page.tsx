'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, MoreHorizontal, Users, Wifi, WifiOff } from 'lucide-react';
import { Editor } from '@/components/editor/Editor';
import { Sidebar } from '@/components/sidebar/Sidebar';
import { Presence } from '@/components/collaboration/Presence';
import { ConnectionStatus } from '@/components/collaboration/ConnectionStatus';
import { Button } from '@/components/ui/Button';
import { useDocumentStore } from '@/hooks/useDocumentStore';
import { useYjsProvider } from '@/hooks/useYjsProvider';

interface DocumentData {
  id: string;
  title: string;
  icon?: string;
}

export default function DocumentPage() {
  const params = useParams();
  const router = useRouter();
  const documentId = params.id as string;

  const [document, setDocument] = useState<DocumentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const { provider, ydoc, awareness, status } = useYjsProvider(documentId);
  const { title, setTitle, setDocumentId } = useDocumentStore();

  useEffect(() => {
    if (documentId) {
      setDocumentId(documentId);
      fetchDocument();
    }
  }, [documentId, setDocumentId]);

  const fetchDocument = async () => {
    try {
      const response = await fetch(`/api/documents/${documentId}`);
      const data = await response.json();
      if (data.success) {
        setDocument(data.data);
        setTitle(data.data.title);
      } else {
        router.push('/');
      }
    } catch (error) {
      console.error('Failed to fetch document:', error);
      router.push('/');
    } finally {
      setLoading(false);
    }
  };

  const updateTitle = async (newTitle: string) => {
    setTitle(newTitle);
    try {
      await fetch(`/api/documents/${documentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle }),
      });
    } catch (error) {
      console.error('Failed to update title:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-medium mb-2">Document not found</h2>
          <Button variant="outline" onClick={() => router.push('/')}>
            Go back home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      {sidebarOpen && (
        <Sidebar
          onClose={() => setSidebarOpen(false)}
          currentDocumentId={documentId}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-14 border-b border-border flex items-center justify-between px-4">
          <div className="flex items-center gap-2">
            {!sidebarOpen && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarOpen(true)}
                className="mr-2"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={() => router.push('/')}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <span className="text-xl">{document.icon || '📄'}</span>
            <input
              type="text"
              value={title || document.title}
              onChange={(e) => updateTitle(e.target.value)}
              className="text-lg font-medium bg-transparent border-none outline-none focus:ring-0 px-2 py-1 rounded hover:bg-accent"
              placeholder="Untitled"
            />
          </div>

          <div className="flex items-center gap-3">
            <ConnectionStatus status={status} />
            {awareness && <Presence awareness={awareness} />}
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </div>
        </header>

        {/* Editor */}
        <main className="flex-1 overflow-auto">
          <div className="max-w-4xl mx-auto px-8 py-8">
            {provider && ydoc && awareness ? (
              <Editor
                documentId={documentId}
                provider={provider}
                ydoc={ydoc}
                awareness={awareness}
              />
            ) : (
              <div className="flex items-center justify-center h-64">
                <div className="animate-pulse text-muted-foreground">
                  Connecting to document...
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
