'use client';

import { useEffect, useState, useCallback } from 'react';
import type { Awareness } from 'y-protocols/awareness';
import type { UserPresence, CursorPosition } from '@realtime-collab/shared';

interface UsePresenceOptions {
  awareness: Awareness | null;
}

interface UsePresenceReturn {
  users: UserPresence[];
  localUser: UserPresence | null;
  updateCursor: (cursor: CursorPosition | null) => void;
}

export function usePresence({ awareness }: UsePresenceOptions): UsePresenceReturn {
  const [users, setUsers] = useState<UserPresence[]>([]);
  const [localUser, setLocalUser] = useState<UserPresence | null>(null);

  useEffect(() => {
    if (!awareness) return;

    const updateUsers = () => {
      const states = awareness.getStates();
      const currentUsers: UserPresence[] = [];

      states.forEach((state, clientId) => {
        if (state.user) {
          const presence: UserPresence = {
            user: state.user,
            cursor: state.cursor || null,
            lastSeen: Date.now(),
          };

          if (clientId === awareness.clientID) {
            setLocalUser(presence);
          } else {
            currentUsers.push(presence);
          }
        }
      });

      setUsers(currentUsers);
    };

    // Initial update
    updateUsers();

    // Listen for awareness changes
    awareness.on('change', updateUsers);

    return () => {
      awareness.off('change', updateUsers);
    };
  }, [awareness]);

  const updateCursor = useCallback(
    (cursor: CursorPosition | null) => {
      if (!awareness) return;

      const localState = awareness.getLocalState();
      if (localState) {
        awareness.setLocalState({
          ...localState,
          cursor,
        });
      }
    },
    [awareness]
  );

  return {
    users,
    localUser,
    updateCursor,
  };
}
