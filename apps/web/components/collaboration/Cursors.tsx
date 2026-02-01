'use client';

import { useEffect, useState } from 'react';
import type { Awareness } from 'y-protocols/awareness';

interface CursorsProps {
  awareness: Awareness;
  editorElement: HTMLElement | null;
}

interface CursorState {
  clientId: number;
  user: {
    name: string;
    color: string;
  };
  cursor: {
    anchor: number;
    head: number;
  };
}

export function Cursors({ awareness, editorElement }: CursorsProps) {
  const [cursors, setCursors] = useState<CursorState[]>([]);

  useEffect(() => {
    const updateCursors = () => {
      const states = awareness.getStates();
      const currentCursors: CursorState[] = [];

      states.forEach((state, clientId) => {
        if (state.user && state.cursor && clientId !== awareness.clientID) {
          currentCursors.push({
            clientId,
            user: state.user,
            cursor: state.cursor,
          });
        }
      });

      setCursors(currentCursors);
    };

    updateCursors();
    awareness.on('change', updateCursors);

    return () => {
      awareness.off('change', updateCursors);
    };
  }, [awareness]);

  // Note: The actual cursor rendering is handled by TipTap's CollaborationCursor extension
  // This component can be used for additional cursor-related UI if needed

  return null;
}
