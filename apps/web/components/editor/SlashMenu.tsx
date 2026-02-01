'use client';

import { useEffect, useRef } from 'react';
import {
  Type,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Code,
  Quote,
  Minus,
  AlertCircle,
  ChevronRight,
} from 'lucide-react';
import type { SlashCommandItem } from '@realtime-collab/shared';

interface SlashMenuProps {
  position: { top: number; left: number };
  commands: SlashCommandItem[];
  selectedIndex: number;
  onSelect: (command: string) => void;
  onClose: () => void;
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Type,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Code,
  Quote,
  Minus,
  AlertCircle,
  ChevronRight,
};

export function SlashMenu({
  position,
  commands,
  selectedIndex,
  onSelect,
  onClose,
}: SlashMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLButtonElement>(null);

  // Scroll selected item into view
  useEffect(() => {
    if (selectedRef.current) {
      selectedRef.current.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [selectedIndex]);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  if (commands.length === 0) {
    return (
      <div
        ref={menuRef}
        className="fixed z-50 w-72 bg-popover border border-border rounded-lg shadow-lg p-2"
        style={{ top: position.top, left: position.left }}
      >
        <div className="text-sm text-muted-foreground px-2 py-4 text-center">
          No matching commands
        </div>
      </div>
    );
  }

  return (
    <div
      ref={menuRef}
      className="fixed z-50 w-72 bg-popover border border-border rounded-lg shadow-lg p-1 max-h-80 overflow-y-auto"
      style={{ top: position.top, left: position.left }}
    >
      <div className="text-xs font-medium text-muted-foreground px-2 py-1 mb-1">
        Basic blocks
      </div>
      {commands.map((command, index) => {
        const Icon = iconMap[command.icon] || Type;
        const isSelected = index === selectedIndex;

        return (
          <button
            key={command.command}
            ref={isSelected ? selectedRef : null}
            onClick={() => onSelect(command.command)}
            className={`w-full flex items-start gap-3 px-2 py-2 rounded-md text-left transition-colors ${
              isSelected
                ? 'bg-accent text-accent-foreground'
                : 'hover:bg-accent hover:text-accent-foreground'
            }`}
          >
            <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-md border border-border bg-background">
              <Icon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm">{command.title}</div>
              <div className="text-xs text-muted-foreground truncate">
                {command.description}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
