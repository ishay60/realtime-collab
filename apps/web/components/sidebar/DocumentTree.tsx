'use client';

import { useState, useMemo } from 'react';
import {
  ChevronRight,
  ChevronDown,
  FileText,
  Plus,
  MoreHorizontal,
  Trash2,
  Copy,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dropdown, DropdownItem, DropdownSeparator } from '@/components/ui/Dropdown';

interface TreeNode {
  id: string;
  title: string;
  icon: string | null;
  children: TreeNode[];
}

interface DocumentTreeProps {
  nodes: TreeNode[];
  currentDocumentId?: string;
  onSelect: (id: string) => void;
  onCreateChild: (parentId: string) => void;
  onDelete: (id: string) => void;
  searchQuery?: string;
  level?: number;
}

interface DocumentTreeItemProps {
  node: TreeNode;
  currentDocumentId?: string;
  onSelect: (id: string) => void;
  onCreateChild: (parentId: string) => void;
  onDelete: (id: string) => void;
  searchQuery?: string;
  level: number;
}

function matchesSearch(node: TreeNode, query: string): boolean {
  if (!query) return true;
  const lowerQuery = query.toLowerCase();
  if (node.title.toLowerCase().includes(lowerQuery)) return true;
  return node.children.some((child) => matchesSearch(child, query));
}

function DocumentTreeItem({
  node,
  currentDocumentId,
  onSelect,
  onCreateChild,
  onDelete,
  searchQuery,
  level,
}: DocumentTreeItemProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  const hasChildren = node.children.length > 0;
  const isSelected = node.id === currentDocumentId;

  // Filter out non-matching nodes when searching
  if (searchQuery && !matchesSearch(node, searchQuery)) {
    return null;
  }

  return (
    <div>
      <div
        className={`group flex items-center gap-1 px-2 py-1 rounded-md cursor-pointer ${
          isSelected
            ? 'bg-accent text-accent-foreground'
            : 'hover:bg-accent/50'
        }`}
        style={{ paddingLeft: `${level * 12 + 8}px` }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {hasChildren ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
            className="p-0.5 hover:bg-accent rounded"
          >
            {isExpanded ? (
              <ChevronDown className="w-3 h-3" />
            ) : (
              <ChevronRight className="w-3 h-3" />
            )}
          </button>
        ) : (
          <span className="w-4" />
        )}

        <button
          className="flex-1 flex items-center gap-2 text-left text-sm truncate"
          onClick={() => onSelect(node.id)}
        >
          <span className="text-base">{node.icon || '📄'}</span>
          <span className="truncate">{node.title || 'Untitled'}</span>
        </button>

        {isHovered && (
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5"
              onClick={(e) => {
                e.stopPropagation();
                onCreateChild(node.id);
              }}
            >
              <Plus className="w-3 h-3" />
            </Button>

            <Dropdown
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreHorizontal className="w-3 h-3" />
                </Button>
              }
              align="end"
            >
              <DropdownItem onClick={() => onCreateChild(node.id)}>
                <Plus className="w-4 h-4 mr-2" />
                Add subpage
              </DropdownItem>
              <DropdownItem onClick={() => {}}>
                <Copy className="w-4 h-4 mr-2" />
                Duplicate
              </DropdownItem>
              <DropdownSeparator />
              <DropdownItem
                onClick={() => onDelete(node.id)}
                className="text-destructive"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </DropdownItem>
            </Dropdown>
          </div>
        )}
      </div>

      {hasChildren && isExpanded && (
        <div>
          {node.children.map((child) => (
            <DocumentTreeItem
              key={child.id}
              node={child}
              currentDocumentId={currentDocumentId}
              onSelect={onSelect}
              onCreateChild={onCreateChild}
              onDelete={onDelete}
              searchQuery={searchQuery}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function DocumentTree({
  nodes,
  currentDocumentId,
  onSelect,
  onCreateChild,
  onDelete,
  searchQuery,
  level = 0,
}: DocumentTreeProps) {
  const filteredNodes = useMemo(() => {
    if (!searchQuery) return nodes;
    return nodes.filter((node) => matchesSearch(node, searchQuery));
  }, [nodes, searchQuery]);

  return (
    <div className="space-y-0.5">
      {filteredNodes.map((node) => (
        <DocumentTreeItem
          key={node.id}
          node={node}
          currentDocumentId={currentDocumentId}
          onSelect={onSelect}
          onCreateChild={onCreateChild}
          onDelete={onDelete}
          searchQuery={searchQuery}
          level={level}
        />
      ))}
    </div>
  );
}
