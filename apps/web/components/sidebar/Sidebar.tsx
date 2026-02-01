'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Plus,
  Search,
  FileText,
  Settings,
  Trash2,
  Home,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { DocumentTree } from './DocumentTree';

interface SidebarProps {
  onClose: () => void;
  currentDocumentId?: string;
}

interface TreeNode {
  id: string;
  title: string;
  icon: string | null;
  children: TreeNode[];
}

export function Sidebar({ onClose, currentDocumentId }: SidebarProps) {
  const router = useRouter();
  const [documents, setDocuments] = useState<TreeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const response = await fetch('/api/documents/tree');
      const data = await response.json();
      if (data.success) {
        setDocuments(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const createDocument = async (parentId?: string) => {
    try {
      const response = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Untitled',
          parentId: parentId || null,
        }),
      });
      const data = await response.json();
      if (data.success) {
        router.push(`/documents/${data.data.id}`);
        fetchDocuments();
      }
    } catch (error) {
      console.error('Failed to create document:', error);
    }
  };

  const deleteDocument = async (documentId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return;

    try {
      await fetch(`/api/documents/${documentId}`, {
        method: 'DELETE',
      });
      fetchDocuments();
      if (documentId === currentDocumentId) {
        router.push('/');
      }
    } catch (error) {
      console.error('Failed to delete document:', error);
    }
  };

  return (
    <div className="w-64 h-screen bg-muted/30 border-r border-border flex flex-col">
      {/* Header */}
      <div className="h-14 flex items-center justify-between px-4 border-b border-border">
        <h2 className="font-semibold text-sm">Workspace</h2>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
      </div>

      {/* Search */}
      <div className="p-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setIsSearching(true)}
            onBlur={() => !searchQuery && setIsSearching(false)}
            className="w-full pl-8 pr-3 py-1.5 text-sm bg-background border border-input rounded-md focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
      </div>

      {/* Navigation */}
      <div className="px-2">
        <Button
          variant="ghost"
          className="w-full justify-start gap-2 text-sm font-normal"
          onClick={() => router.push('/')}
        >
          <Home className="w-4 h-4" />
          Home
        </Button>
      </div>

      {/* Documents */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        <div className="flex items-center justify-between px-2 mb-2">
          <span className="text-xs font-medium text-muted-foreground uppercase">
            Documents
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-5 w-5"
            onClick={() => createDocument()}
          >
            <Plus className="w-3 h-3" />
          </Button>
        </div>

        {loading ? (
          <div className="space-y-1">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-7 bg-muted rounded animate-pulse" />
            ))}
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">No documents yet</p>
            <Button
              variant="ghost"
              size="sm"
              className="mt-2"
              onClick={() => createDocument()}
            >
              <Plus className="w-4 h-4 mr-1" />
              Create one
            </Button>
          </div>
        ) : (
          <DocumentTree
            nodes={documents}
            currentDocumentId={currentDocumentId}
            onSelect={(id) => router.push(`/documents/${id}`)}
            onCreateChild={createDocument}
            onDelete={deleteDocument}
            searchQuery={searchQuery}
          />
        )}
      </div>

      {/* Footer */}
      <div className="p-2 border-t border-border">
        <Button
          variant="ghost"
          className="w-full justify-start gap-2 text-sm font-normal"
        >
          <Trash2 className="w-4 h-4" />
          Trash
        </Button>
        <Button
          variant="ghost"
          className="w-full justify-start gap-2 text-sm font-normal"
        >
          <Settings className="w-4 h-4" />
          Settings
        </Button>
      </div>
    </div>
  );
}
