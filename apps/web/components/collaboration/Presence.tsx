'use client';

import { useEffect, useState } from 'react';
import type { Awareness } from 'y-protocols/awareness';
import { Tooltip } from '@/components/ui/Tooltip';
import { getInitials } from '@realtime-collab/shared';

interface PresenceProps {
  awareness: Awareness;
}

interface UserState {
  clientId: number;
  user: {
    id: string;
    name: string;
    color: string;
  };
}

export function Presence({ awareness }: PresenceProps) {
  const [users, setUsers] = useState<UserState[]>([]);

  useEffect(() => {
    const updateUsers = () => {
      const states = awareness.getStates();
      const currentUsers: UserState[] = [];

      states.forEach((state, clientId) => {
        if (state.user && clientId !== awareness.clientID) {
          currentUsers.push({
            clientId,
            user: state.user,
          });
        }
      });

      setUsers(currentUsers);
    };

    updateUsers();
    awareness.on('change', updateUsers);

    return () => {
      awareness.off('change', updateUsers);
    };
  }, [awareness]);

  if (users.length === 0) {
    return null;
  }

  const displayUsers = users.slice(0, 5);
  const remainingCount = users.length - 5;

  return (
    <div className="flex items-center -space-x-2">
      {displayUsers.map(({ clientId, user }) => (
        <Tooltip key={clientId} content={user.name}>
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium text-white border-2 border-background"
            style={{ backgroundColor: user.color }}
          >
            {getInitials(user.name)}
          </div>
        </Tooltip>
      ))}

      {remainingCount > 0 && (
        <Tooltip content={`${remainingCount} more`}>
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium bg-muted text-muted-foreground border-2 border-background">
            +{remainingCount}
          </div>
        </Tooltip>
      )}
    </div>
  );
}
