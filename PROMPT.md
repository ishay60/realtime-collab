# ✏️ realtime-collab - Real-Time Collaborative Editor

## Project Goal
Build a Notion-like real-time collaborative document editor with conflict-free editing using CRDTs. Demonstrates full-stack expertise, real-time systems, complex state management, and understanding of distributed data structures.

## Why This Project?
- Shows advanced frontend skills (React, complex state)
- Demonstrates real-time systems knowledge (WebSockets, operational transforms)
- CRDTs show distributed systems understanding
- Full-stack integration (auth, persistence, sync)

---

## Core Features to Implement

### Phase 1: Editor Foundation
- [ ] Block-based editor (like Notion)
- [ ] Rich text formatting (bold, italic, headings, lists)
- [ ] Slash commands menu ("/heading", "/list", "/code")
- [ ] Drag-and-drop block reordering
- [ ] Keyboard shortcuts

### Phase 2: Real-Time Collaboration
- [ ] WebSocket connection management
- [ ] CRDT-based conflict resolution (Yjs)
- [ ] Presence indicators (who's online)
- [ ] Live cursors showing collaborator positions
- [ ] Offline support with sync on reconnect

### Phase 3: Document Features
- [ ] Multiple document support
- [ ] Document tree/hierarchy
- [ ] Comments and mentions
- [ ] Version history
- [ ] Export (Markdown, PDF, HTML)

### Phase 4: Production Features
- [ ] User authentication (OAuth)
- [ ] Document permissions (view/edit/admin)
- [ ] Full-text search across documents
- [ ] Image uploads and embeds
- [ ] Link previews

---

## Technical Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (React)                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │   Editor    │  │  Presence   │  │   Sidebar   │         │
│  │  (TipTap)   │  │  Awareness  │  │   (Tree)    │         │
│  └──────┬──────┘  └──────┬──────┘  └─────────────┘         │
│         │                │                                   │
│  ┌──────▼────────────────▼──────┐                          │
│  │         Yjs Document          │                          │
│  │    (CRDT State Container)     │                          │
│  └──────────────┬────────────────┘                          │
└─────────────────┼───────────────────────────────────────────┘
                  │ WebSocket
┌─────────────────▼───────────────────────────────────────────┐
│                   Backend (Node.js)                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │  WebSocket  │  │   REST API  │  │    Auth     │         │
│  │   Server    │  │   Server    │  │  (Passport) │         │
│  └──────┬──────┘  └──────┬──────┘  └─────────────┘         │
│         │                │                                   │
│  ┌──────▼────────────────▼──────┐                          │
│  │      Y-websocket Provider     │                          │
│  └──────────────┬────────────────┘                          │
└─────────────────┼───────────────────────────────────────────┘
                  │
┌─────────────────▼───────────────────────────────────────────┐
│                    Storage Layer                             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │ PostgreSQL  │  │    Redis    │  │     S3      │         │
│  │ (Metadata)  │  │  (Pub/Sub)  │  │  (Uploads)  │         │
│  └─────────────┘  └─────────────┘  └─────────────┘         │
└─────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

### Frontend
```json
{
  "framework": "Next.js 14 (App Router)",
  "editor": "TipTap (ProseMirror-based)",
  "crdt": "Yjs + y-websocket",
  "state": "Zustand",
  "styling": "Tailwind CSS + shadcn/ui",
  "animations": "Framer Motion"
}
```

### Backend
```json
{
  "runtime": "Node.js + TypeScript",
  "framework": "Fastify or Express",
  "websocket": "ws + y-websocket",
  "database": "PostgreSQL + Prisma",
  "cache": "Redis",
  "auth": "NextAuth.js or Passport"
}
```

---

## Editor Block Types

```typescript
type BlockType =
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

interface Block {
  id: string;
  type: BlockType;
  content: JSONContent;  // ProseMirror/TipTap content
  children?: Block[];    // For nested blocks
  props?: Record<string, any>;
}
```

---

## CRDT Implementation with Yjs

```typescript
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';

// Create Yjs document
const ydoc = new Y.Doc();

// Define shared types
const yBlocks = ydoc.getArray<Y.Map<any>>('blocks');
const yMeta = ydoc.getMap('meta');

// Connect to server
const provider = new WebsocketProvider(
  'wss://api.example.com',
  `document-${documentId}`,
  ydoc
);

// Awareness for presence
const awareness = provider.awareness;
awareness.setLocalState({
  user: {
    name: 'Ishay',
    color: '#ff6b6b',
  },
  cursor: null,
});

// Listen for remote changes
yBlocks.observe((event) => {
  // Update React state when remote changes arrive
  updateBlocks(yBlocks.toArray());
});

// Make local changes
const addBlock = (block: Block) => {
  const yBlock = new Y.Map();
  yBlock.set('id', block.id);
  yBlock.set('type', block.type);
  yBlock.set('content', new Y.XmlFragment());
  yBlocks.push([yBlock]);
};
```

---

## API Endpoints

```
# Documents
POST   /api/documents              - Create document
GET    /api/documents/:id          - Get document metadata
PATCH  /api/documents/:id          - Update metadata
DELETE /api/documents/:id          - Delete document
GET    /api/documents              - List user's documents

# Collaboration
WS     /ws/document/:id            - WebSocket for real-time sync

# Versions
GET    /api/documents/:id/versions - List version history
GET    /api/documents/:id/versions/:v - Get specific version
POST   /api/documents/:id/restore/:v  - Restore to version

# Comments
POST   /api/documents/:id/comments - Add comment
GET    /api/documents/:id/comments - List comments
DELETE /api/comments/:id           - Delete comment

# Sharing
POST   /api/documents/:id/share    - Share with users
GET    /api/documents/:id/permissions - Get permissions
```

---

## File Structure

```
realtime-collab/
├── package.json
├── README.md
├── LICENSE
├── docker-compose.yml
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── deploy.yml
├── apps/
│   ├── web/                    # Next.js frontend
│   │   ├── app/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── documents/
│   │   │   │   ├── [id]/
│   │   │   │   │   └── page.tsx
│   │   │   │   └── page.tsx
│   │   │   └── api/
│   │   ├── components/
│   │   │   ├── editor/
│   │   │   │   ├── Editor.tsx
│   │   │   │   ├── Toolbar.tsx
│   │   │   │   ├── SlashMenu.tsx
│   │   │   │   ├── blocks/
│   │   │   │   │   ├── Paragraph.tsx
│   │   │   │   │   ├── Heading.tsx
│   │   │   │   │   ├── CodeBlock.tsx
│   │   │   │   │   └── ...
│   │   │   │   └── extensions/
│   │   │   ├── collaboration/
│   │   │   │   ├── Cursors.tsx
│   │   │   │   ├── Presence.tsx
│   │   │   │   └── ConnectionStatus.tsx
│   │   │   ├── sidebar/
│   │   │   │   ├── DocumentTree.tsx
│   │   │   │   └── Search.tsx
│   │   │   └── ui/
│   │   ├── hooks/
│   │   │   ├── useYjsDocument.ts
│   │   │   ├── usePresence.ts
│   │   │   └── useDocument.ts
│   │   └── lib/
│   │       ├── yjs.ts
│   │       └── editor.ts
│   └── server/                 # Backend
│       ├── src/
│       │   ├── index.ts
│       │   ├── websocket/
│       │   │   ├── server.ts
│       │   │   └── document.ts
│       │   ├── routes/
│       │   │   ├── documents.ts
│       │   │   └── auth.ts
│       │   └── services/
│       │       ├── persistence.ts
│       │       └── search.ts
│       └── prisma/
│           └── schema.prisma
└── packages/
    └── shared/                 # Shared types
        ├── types.ts
        └── utils.ts
```

---

## Database Schema (Prisma)

```prisma
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  avatar    String?
  documents DocumentPermission[]
  comments  Comment[]
  createdAt DateTime @default(now())
}

model Document {
  id          String   @id @default(cuid())
  title       String   @default("Untitled")
  icon        String?
  parentId    String?
  parent      Document? @relation("DocumentTree", fields: [parentId], references: [id])
  children    Document[] @relation("DocumentTree")
  permissions DocumentPermission[]
  versions    DocumentVersion[]
  comments    Comment[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model DocumentPermission {
  id         String   @id @default(cuid())
  documentId String
  document   Document @relation(fields: [documentId], references: [id])
  userId     String
  user       User     @relation(fields: [userId], references: [id])
  role       Role     @default(VIEWER)

  @@unique([documentId, userId])
}

enum Role {
  VIEWER
  EDITOR
  ADMIN
}

model DocumentVersion {
  id         String   @id @default(cuid())
  documentId String
  document   Document @relation(fields: [documentId], references: [id])
  snapshot   Bytes    // Yjs state vector
  createdAt  DateTime @default(now())
}

model Comment {
  id         String   @id @default(cuid())
  documentId String
  document   Document @relation(fields: [documentId], references: [id])
  userId     String
  user       User     @relation(fields: [userId], references: [id])
  content    String
  blockId    String?  // Reference to block being commented on
  resolved   Boolean  @default(false)
  createdAt  DateTime @default(now())
}
```

---

## Key Technical Challenges

### 1. Conflict Resolution
Yjs uses CRDTs (Conflict-free Replicated Data Types) which mathematically guarantee eventual consistency without central coordination.

### 2. Cursor Synchronization
Use Yjs awareness protocol to share cursor positions:
```typescript
// Update cursor position
awareness.setLocalStateField('cursor', {
  anchor: selection.anchor,
  head: selection.head,
});

// Render remote cursors
awareness.on('change', () => {
  const states = awareness.getStates();
  renderCursors(states);
});
```

### 3. Offline Support
```typescript
// Use IndexedDB for offline persistence
import { IndexeddbPersistence } from 'y-indexeddb';

const persistence = new IndexeddbPersistence(documentId, ydoc);
persistence.on('synced', () => {
  console.log('Loaded from IndexedDB');
});
```

---

## Success Criteria

This project is complete when:
1. Multiple users can edit the same document simultaneously
2. No conflicts occur - all changes merge correctly
3. Works offline and syncs when reconnected
4. Cursor positions and presence are visible in real-time
5. Has version history with restore capability
6. Performance: <100ms latency for edits, handles 50+ concurrent users
