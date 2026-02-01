'use client';

import { Wifi, WifiOff, Loader2, AlertCircle } from 'lucide-react';
import { ConnectionStatus as Status } from '@realtime-collab/shared';
import { Tooltip } from '@/components/ui/Tooltip';

interface ConnectionStatusProps {
  status: Status;
}

const statusConfig = {
  [Status.CONNECTING]: {
    icon: Loader2,
    label: 'Connecting...',
    className: 'text-yellow-500 animate-spin',
  },
  [Status.CONNECTED]: {
    icon: Wifi,
    label: 'Connected',
    className: 'text-green-500',
  },
  [Status.DISCONNECTED]: {
    icon: WifiOff,
    label: 'Disconnected',
    className: 'text-red-500',
  },
  [Status.RECONNECTING]: {
    icon: Loader2,
    label: 'Reconnecting...',
    className: 'text-yellow-500 animate-spin',
  },
  [Status.ERROR]: {
    icon: AlertCircle,
    label: 'Connection error',
    className: 'text-red-500',
  },
};

export function ConnectionStatus({ status }: ConnectionStatusProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <Tooltip content={config.label}>
      <div className="flex items-center gap-1.5">
        <Icon className={`w-4 h-4 ${config.className}`} />
        <span className="text-sm text-muted-foreground hidden sm:inline">
          {config.label}
        </span>
      </div>
    </Tooltip>
  );
}
