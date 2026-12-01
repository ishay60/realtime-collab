import type { SlashCommandItem } from './types.js';

// WebSocket configuration
export const WS_CONFIG = {
  RECONNECT_INTERVAL: 1000,
  MAX_RECONNECT_INTERVAL: 30000,
  RECONNECT_MULTIPLIER: 1.5,
  PING_INTERVAL: 30000,
  CONNECTION_TIMEOUT: 5000,
} as const;

// Editor configuration
export const EDITOR_CONFIG = {
  AUTOSAVE_INTERVAL: 2000,
  MAX_HISTORY_ENTRIES: 100,
  DEFAULT_TITLE: 'Untitled',
  DEBOUNCE_SAVE: 500,
} as const;

// Slash commands configuration
export const SLASH_COMMANDS: SlashCommandItem[] = [
  {
    title: 'Text',
    description: 'Just start writing with plain text.',
    icon: 'Type',
    command: 'paragraph',
    blockType: 'paragraph',
    keywords: ['text', 'plain', 'paragraph'],
  },
  {
    title: 'Heading 1',
    description: 'Big section heading.',
    icon: 'Heading1',
    command: 'heading1',
    blockType: 'heading1',
    keywords: ['h1', 'heading', 'title', 'big'],
  },
  {
    title: 'Heading 2',
    description: 'Medium section heading.',
    icon: 'Heading2',
    command: 'heading2',
    blockType: 'heading2',
    keywords: ['h2', 'heading', 'subtitle', 'medium'],
  },
  {
    title: 'Heading 3',
    description: 'Small section heading.',
    icon: 'Heading3',
    command: 'heading3',
    blockType: 'heading3',
    keywords: ['h3', 'heading', 'small'],
  },
  {
    title: 'Bullet List',
    description: 'Create a simple bulleted list.',
    icon: 'List',
    command: 'bulletList',
    blockType: 'bulletList',
    keywords: ['ul', 'unordered', 'bullet', 'list'],
  },
  {
    title: 'Numbered List',
    description: 'Create a numbered list.',
    icon: 'ListOrdered',
    command: 'numberedList',
    blockType: 'numberedList',
    keywords: ['ol', 'ordered', 'number', 'list'],
  },
  {
    title: 'To-do List',
    description: 'Track tasks with a to-do list.',
    icon: 'CheckSquare',
    command: 'todoList',
    blockType: 'todoList',
    keywords: ['todo', 'task', 'checkbox', 'check'],
  },
  {
    title: 'Code Block',
    description: 'Capture a code snippet.',
    icon: 'Code',
    command: 'codeBlock',
    blockType: 'codeBlock',
    keywords: ['code', 'pre', 'snippet', 'programming'],
  },
  {
    title: 'Quote',
    description: 'Capture a quote.',
    icon: 'Quote',
    command: 'blockquote',
    blockType: 'blockquote',
    keywords: ['quote', 'blockquote', 'cite'],
  },
  {
    title: 'Divider',
    description: 'Visually divide blocks.',
    icon: 'Minus',
    command: 'divider',
    blockType: 'divider',
    keywords: ['hr', 'divider', 'separator', 'line'],
  },
  {
    title: 'Callout',
    description: 'Make content stand out.',
    icon: 'AlertCircle',
    command: 'callout',
    blockType: 'callout',
    keywords: ['callout', 'info', 'warning', 'note'],
  },
  {
    title: 'Toggle',
    description: 'Toggles can hide and show content.',
    icon: 'ChevronRight',
    command: 'toggle',
    blockType: 'toggle',
    keywords: ['toggle', 'collapse', 'expand', 'accordion'],
  },
];

// Keyboard shortcuts
export const KEYBOARD_SHORTCUTS = {
  bold: { key: 'b', modifier: 'mod' },
  italic: { key: 'i', modifier: 'mod' },
  underline: { key: 'u', modifier: 'mod' },
  strikethrough: { key: 'd', modifier: 'mod+shift' },
  code: { key: 'e', modifier: 'mod' },
  link: { key: 'k', modifier: 'mod' },
  undo: { key: 'z', modifier: 'mod' },
  redo: { key: 'z', modifier: 'mod+shift' },
  save: { key: 's', modifier: 'mod' },
} as const;

// API endpoints
export const API_ENDPOINTS = {
  DOCUMENTS: '/api/documents',
  USERS: '/api/users',
  AUTH: '/api/auth',
  COMMENTS: '/api/comments',
  VERSIONS: '/api/versions',
} as const;

// Default document content
export const DEFAULT_DOCUMENT_CONTENT = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [],
    },
  ],
};

// Presence colors
export const PRESENCE_COLORS = [
  '#FF6B6B',
  '#4ECDC4',
  '#45B7D1',
  '#96CEB4',
  '#FFEAA7',
  '#DDA0DD',
  '#98D8C8',
  '#F7DC6F',
  '#BB8FCE',
  '#85C1E9',
] as const;

// Max limits
export const LIMITS = {
  MAX_DOCUMENT_TITLE_LENGTH: 255,
  MAX_COLLABORATORS: 50,
  MAX_DOCUMENT_SIZE_MB: 10,
  MAX_UPLOAD_SIZE_MB: 5,
} as const;
