'use client';

import { useState, useCallback, useMemo } from 'react';
import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import type { Editor } from '@tiptap/react';
import { SLASH_COMMANDS } from '@realtime-collab/shared';
import type { SlashCommandItem } from '@realtime-collab/shared';

interface SlashCommandsState {
  isOpen: boolean;
  query: string;
  position: { top: number; left: number } | null;
  range: { from: number; to: number } | null;
}

const slashCommandsPluginKey = new PluginKey('slashCommands');

export function useSlashCommands() {
  const [isSlashMenuOpen, setIsSlashMenuOpen] = useState(false);
  const [slashMenuPosition, setSlashMenuPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [range, setRange] = useState<{ from: number; to: number } | null>(null);

  const filteredCommands = useMemo(() => {
    if (!query) return SLASH_COMMANDS;

    const lowerQuery = query.toLowerCase();
    return SLASH_COMMANDS.filter(
      (cmd) =>
        cmd.title.toLowerCase().includes(lowerQuery) ||
        cmd.command.toLowerCase().includes(lowerQuery) ||
        cmd.keywords?.some((keyword) => keyword.toLowerCase().includes(lowerQuery))
    );
  }, [query]);

  const openMenu = useCallback(
    (position: { top: number; left: number }, newRange: { from: number; to: number }) => {
      setSlashMenuPosition(position);
      setRange(newRange);
      setIsSlashMenuOpen(true);
      setQuery('');
      setSelectedIndex(0);
    },
    []
  );

  const closeMenu = useCallback(() => {
    setIsSlashMenuOpen(false);
    setSlashMenuPosition(null);
    setQuery('');
    setSelectedIndex(0);
    setRange(null);
  }, []);

  const updateQuery = useCallback((newQuery: string) => {
    setQuery(newQuery);
    setSelectedIndex(0);
  }, []);

  const handleSelect = useCallback(
    (editor: Editor, command: string) => {
      if (!range) return;

      // Delete the slash command text
      editor.chain().focus().deleteRange(range).run();

      // Execute the command
      switch (command) {
        case 'paragraph':
          editor.chain().focus().setParagraph().run();
          break;
        case 'heading1':
          editor.chain().focus().toggleHeading({ level: 1 }).run();
          break;
        case 'heading2':
          editor.chain().focus().toggleHeading({ level: 2 }).run();
          break;
        case 'heading3':
          editor.chain().focus().toggleHeading({ level: 3 }).run();
          break;
        case 'bulletList':
          editor.chain().focus().toggleBulletList().run();
          break;
        case 'numberedList':
          editor.chain().focus().toggleOrderedList().run();
          break;
        case 'todoList':
          editor.chain().focus().toggleTaskList().run();
          break;
        case 'codeBlock':
          editor.chain().focus().toggleCodeBlock().run();
          break;
        case 'blockquote':
          editor.chain().focus().toggleBlockquote().run();
          break;
        case 'divider':
          editor.chain().focus().setHorizontalRule().run();
          break;
        default:
          break;
      }

      closeMenu();
    },
    [range, closeMenu]
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!isSlashMenuOpen) return false;

      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          setSelectedIndex((prev) =>
            prev < filteredCommands.length - 1 ? prev + 1 : 0
          );
          return true;

        case 'ArrowUp':
          event.preventDefault();
          setSelectedIndex((prev) =>
            prev > 0 ? prev - 1 : filteredCommands.length - 1
          );
          return true;

        case 'Enter':
          event.preventDefault();
          if (filteredCommands[selectedIndex]) {
            return true; // Will be handled by the component
          }
          return false;

        case 'Escape':
          event.preventDefault();
          closeMenu();
          return true;

        default:
          return false;
      }
    },
    [isSlashMenuOpen, filteredCommands, selectedIndex, closeMenu]
  );

  const slashCommandsExtension = useMemo(
    () =>
      Extension.create({
        name: 'slashCommands',

        addProseMirrorPlugins() {
          return [
            new Plugin({
              key: slashCommandsPluginKey,
              props: {
                handleTextInput: (view, from, to, text) => {
                  // Check if we're typing a slash at the beginning of a line or after whitespace
                  if (text === '/') {
                    const $from = view.state.doc.resolve(from);
                    const textBefore = $from.parent.textBetween(
                      0,
                      $from.parentOffset,
                      undefined,
                      '\ufffc'
                    );

                    // Only open menu if slash is at start of line or after whitespace
                    if (textBefore === '' || textBefore.endsWith(' ')) {
                      // Get cursor position
                      const coords = view.coordsAtPos(from);
                      const editorRect = view.dom.getBoundingClientRect();

                      openMenu(
                        {
                          top: coords.bottom + 8,
                          left: Math.max(coords.left, editorRect.left),
                        },
                        { from, to: to + 1 }
                      );
                    }
                  } else if (isSlashMenuOpen && range) {
                    // Update query while typing
                    const newQuery = query + text;
                    updateQuery(newQuery);
                    setRange({ ...range, to: range.to + text.length });
                  }

                  return false;
                },

                handleKeyDown: (view, event) => {
                  if (!isSlashMenuOpen) return false;

                  if (event.key === 'Backspace' && query.length > 0) {
                    updateQuery(query.slice(0, -1));
                    if (range) {
                      setRange({ ...range, to: range.to - 1 });
                    }
                    return false;
                  }

                  if (event.key === 'Backspace' && query.length === 0) {
                    closeMenu();
                    return false;
                  }

                  return false;
                },
              },
            }),
          ];
        },
      }),
    [isSlashMenuOpen, query, range, openMenu, closeMenu, updateQuery]
  );

  return {
    slashCommandsExtension,
    isSlashMenuOpen,
    slashMenuPosition,
    filteredCommands,
    selectedIndex,
    handleSelect,
    handleKeyDown,
    closeMenu,
  };
}
