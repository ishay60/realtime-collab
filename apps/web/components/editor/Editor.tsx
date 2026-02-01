'use client';

import { useCallback, useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import Highlight from '@tiptap/extension-highlight';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Link from '@tiptap/extension-link';
import Underline from '@tiptap/extension-underline';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { common, createLowlight } from 'lowlight';
import * as Y from 'yjs';
import type { WebsocketProvider } from 'y-websocket';
import type { Awareness } from 'y-protocols/awareness';

import { Toolbar } from './Toolbar';
import { SlashMenu } from './SlashMenu';
import { useSlashCommands } from './extensions/SlashCommands';

interface EditorProps {
  documentId: string;
  provider: WebsocketProvider;
  ydoc: Y.Doc;
  awareness: Awareness;
}

const lowlight = createLowlight(common);

export function Editor({ documentId, provider, ydoc, awareness }: EditorProps) {
  const { slashCommandsExtension, isSlashMenuOpen, slashMenuPosition, filteredCommands, selectedIndex, handleSelect, handleKeyDown, closeMenu } = useSlashCommands();

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        history: false, // Disable built-in history, use Yjs
        codeBlock: false, // Use CodeBlockLowlight instead
      }),
      Placeholder.configure({
        placeholder: ({ node }) => {
          if (node.type.name === 'heading') {
            return 'Heading...';
          }
          return 'Type "/" for commands, or start writing...';
        },
      }),
      Collaboration.configure({
        document: ydoc,
      }),
      CollaborationCursor.configure({
        provider,
        user: awareness.getLocalState()?.user || {
          name: 'Anonymous',
          color: '#888888',
        },
      }),
      Highlight.configure({
        multicolor: true,
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-primary underline underline-offset-4 cursor-pointer',
        },
      }),
      Underline,
      CodeBlockLowlight.configure({
        lowlight,
        HTMLAttributes: {
          class: 'bg-muted rounded-md p-4 font-mono text-sm overflow-x-auto',
        },
      }),
      slashCommandsExtension,
    ],
    editorProps: {
      attributes: {
        class: 'prose prose-sm sm:prose-base max-w-none focus:outline-none min-h-[500px]',
      },
      handleKeyDown: (view, event) => {
        if (isSlashMenuOpen) {
          return handleKeyDown(event);
        }
        return false;
      },
    },
    autofocus: 'end',
  });

  // Update cursor position in awareness
  useEffect(() => {
    if (!editor || !awareness) return;

    const updateCursor = () => {
      const { selection } = editor.state;
      const localState = awareness.getLocalState();

      if (localState) {
        awareness.setLocalState({
          ...localState,
          cursor: {
            anchor: selection.anchor,
            head: selection.head,
          },
        });
      }
    };

    editor.on('selectionUpdate', updateCursor);
    editor.on('transaction', updateCursor);

    return () => {
      editor.off('selectionUpdate', updateCursor);
      editor.off('transaction', updateCursor);
    };
  }, [editor, awareness]);

  // Handle slash command selection
  const onSelectCommand = useCallback(
    (command: string) => {
      if (!editor) return;

      handleSelect(editor, command);
    },
    [editor, handleSelect]
  );

  if (!editor) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">Loading editor...</div>
      </div>
    );
  }

  return (
    <div className="relative">
      <Toolbar editor={editor} />

      <div className="mt-4">
        <EditorContent editor={editor} />
      </div>

      {isSlashMenuOpen && slashMenuPosition && (
        <SlashMenu
          position={slashMenuPosition}
          commands={filteredCommands}
          selectedIndex={selectedIndex}
          onSelect={onSelectCommand}
          onClose={closeMenu}
        />
      )}
    </div>
  );
}
