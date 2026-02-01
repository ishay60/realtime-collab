'use client';

import { useState } from 'react';
import { NodeViewWrapper, NodeViewContent, NodeViewProps } from '@tiptap/react';
import { ChevronRight, ChevronDown } from 'lucide-react';

export function ToggleBlock(props: NodeViewProps) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <NodeViewWrapper>
      <div className="toggle">
        <button
          className="toggle-button flex items-center gap-1 font-medium text-left w-full py-1 hover:bg-accent rounded"
          onClick={() => setIsOpen(!isOpen)}
          contentEditable={false}
        >
          {isOpen ? (
            <ChevronDown className="w-4 h-4 flex-shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 flex-shrink-0" />
          )}
          <span>Toggle</span>
        </button>
        {isOpen && (
          <div className="toggle-content pl-5 mt-1">
            <NodeViewContent className="outline-none" />
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}
