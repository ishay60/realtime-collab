// Block types supported by the editor
export type BlockType =
  | 'paragraph'
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'bulletList'
  | 'numberedList'
  | 'todoList'
  | 'codeBlock'
  | 'blockquote'
  | 'divider'
  | 'image'
  | 'callout'
  | 'toggle'
  | 'table';

// Block structure
export interface Block {
  id: string;
  type: BlockType;
  content: JSONContent;
  children?: Block[];
  props?: Record<string, unknown>;
}

// TipTap/ProseMirror JSON content structure
export interface JSONContent {
  type?: string;
  attrs?: Record<string, unknown>;
  content?: JSONContent[];
  marks?: {
    type: string;
    attrs?: Record<string, unknown>;
  }[];
  text?: string;
}

// Document metadata
export interface Document {
  id: string;
  title: string;
  icon?: string;
  parentId?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// User types
export interface User {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
  color?: string;
}

// Collaboration presence
export interface UserPresence {
  user: User;
  cursor?: CursorPosition | null;
  lastSeen: number;
}

export interface CursorPosition {
  anchor: number;
  head: number;
  blockId?: string;
}

// Permission roles
export enum Role {
  VIEWER = 'VIEWER',
  EDITOR = 'EDITOR',
  ADMIN = 'ADMIN',
}

export interface DocumentPermission {
  id: string;
  documentId: string;
  userId: string;
  role: Role;
}

// WebSocket message types
export enum WSMessageType {
  // Connection
  CONNECT = 'connect',
  DISCONNECT = 'disconnect',
  PING = 'ping',
  PONG = 'pong',

  // Sync
  SYNC_STEP_1 = 'sync-step-1',
  SYNC_STEP_2 = 'sync-step-2',
  SYNC_UPDATE = 'sync-update',

  // Awareness
  AWARENESS_UPDATE = 'awareness-update',
  AWARENESS_QUERY = 'awareness-query',

  // Document
  DOC_LOADED = 'doc-loaded',
  DOC_ERROR = 'doc-error',
}

export interface WSMessage {
  type: WSMessageType;
  payload?: unknown;
  timestamp?: number;
}

// API response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Document tree node for sidebar
export interface DocumentTreeNode {
  id: string;
  title: string;
  icon?: string;
  children: DocumentTreeNode[];
  isExpanded?: boolean;
}

// Connection status
export enum ConnectionStatus {
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  DISCONNECTED = 'disconnected',
  RECONNECTING = 'reconnecting',
  ERROR = 'error',
}

// Slash command menu item
export interface SlashCommandItem {
  title: string;
  description: string;
  icon: string;
  command: string;
  blockType: BlockType;
  keywords?: string[];
}

// Editor state
export interface EditorState {
  documentId: string | null;
  isLoading: boolean;
  isSaving: boolean;
  lastSaved?: Date;
  connectionStatus: ConnectionStatus;
  collaborators: UserPresence[];
}

// Version history
export interface DocumentVersion {
  id: string;
  documentId: string;
  createdAt: Date;
  createdBy?: User;
  snapshot: Uint8Array;
}

// Comment
export interface Comment {
  id: string;
  documentId: string;
  userId: string;
  user?: User;
  content: string;
  blockId?: string;
  resolved: boolean;
  createdAt: Date;
}
