'use client';

import { NodeViewWrapper, NodeViewContent, NodeViewProps } from '@tiptap/react';
import { Info, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

const CALLOUT_TYPES = {
  info: {
    icon: Info,
    className: 'bg-blue-50 border-blue-200 text-blue-900',
  },
  warning: {
    icon: AlertTriangle,
    className: 'bg-yellow-50 border-yellow-200 text-yellow-900',
  },
  success: {
    icon: CheckCircle,
    className: 'bg-green-50 border-green-200 text-green-900',
  },
  error: {
    icon: XCircle,
    className: 'bg-red-50 border-red-200 text-red-900',
  },
};

type CalloutType = keyof typeof CALLOUT_TYPES;

export function CalloutBlock(props: NodeViewProps) {
  const type = (props.node.attrs.type as CalloutType) || 'info';
  const { icon: Icon, className } = CALLOUT_TYPES[type];

  return (
    <NodeViewWrapper>
      <div className={`callout flex gap-3 p-4 rounded-lg border ${className}`}>
        <div className="callout-icon flex-shrink-0 mt-0.5">
          <Icon className="w-5 h-5" />
        </div>
        <div className="callout-content flex-1">
          <NodeViewContent className="outline-none" />
        </div>
      </div>
    </NodeViewWrapper>
  );
}
