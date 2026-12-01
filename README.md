# Realtime Collab

A Notion-like real-time collaborative document editor with CRDT-based conflict resolution.

## Features

### Phase 1: Editor Foundation
- Block-based editor (like Notion) using TipTap
- Rich text formatting (bold, italic, headings, lists)
- Slash commands menu ("/heading", "/list", "/code")
- Drag-and-drop block reordering
- Keyboard shortcuts

### Phase 2: Real-Time Collaboration
- WebSocket connection management
- CRDT-based conflict resolution using Yjs
- Presence indicators (who's online)
- Live cursors showing collaborator positions
- Offline support with IndexedDB persistence and sync on reconnect

### Additional Features
- Multiple document support with hierarchical organization
- Document tree/sidebar navigation
- Version history with snapshots
- RESTful API for document management

## Status

CI checks on every pull request: install, lint, unit tests (shared, web, server against PostgreSQL and Redis), production build, starting the compiled server and calling `/health`, and building both Docker images.

Not covered yet: there are no end-to-end tests of the editor or of two clients collaborating, so the collaboration features above are not verified automatically.

## Tech Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Editor**: TipTap (ProseMirror-based)
- **CRDT**: Yjs + y-websocket + y-indexeddb
- **State Management**: Zustand
- **Styling**: Tailwind CSS

### Backend
- **Runtime**: Node.js + TypeScript
- **Framework**: Fastify
- **WebSocket**: @fastify/websocket + Yjs protocols
- **Database**: PostgreSQL + Prisma
- **Cache/Pub-Sub**: Redis

## Getting Started

### Prerequisites
- Node.js 20+
- PostgreSQL 16+
- Redis 7+
- npm (the repo uses npm workspaces)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/ishay60/realtime-collab.git
cd realtime-collab
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
# Server
cp apps/server/.env.example apps/server/.env
```

4. Start the database and Redis:
```bash
docker-compose up -d postgres redis
```

5. Set up the database:
```bash
npm run db:generate -w @realtime-collab/server
npm run db:push -w @realtime-collab/server
```

6. Start the development servers:
```bash
npm run dev
```

The frontend will be available at http://localhost:3000 and the API at http://localhost:3001.

### Using Docker Compose

To run the entire stack with Docker:

```bash
docker-compose up
```

This will start:
- PostgreSQL database on port 5432
- Redis on port 6379
- Backend server on port 3001
- Frontend on port 3000

## Project Structure

```
realtime-collab/
├── apps/
│   ├── web/                    # Next.js frontend
│   │   ├── app/                # App Router pages
│   │   ├── components/         # React components
│   │   │   ├── editor/         # TipTap editor components
│   │   │   ├── collaboration/  # Presence, cursors
│   │   │   ├── sidebar/        # Document tree
│   │   │   └── ui/             # Shared UI components
│   │   ├── hooks/              # React hooks
│   │   └── lib/                # Utilities
│   └── server/                 # Fastify backend
│       ├── src/
│       │   ├── routes/         # API endpoints
│       │   ├── services/       # Business logic
│       │   └── websocket/      # WebSocket handlers
│       └── prisma/             # Database schema
├── packages/
│   └── shared/                 # Shared types and utilities
└── docker-compose.yml
```

## API Endpoints

### Documents
- `POST /api/documents` - Create a new document
- `GET /api/documents` - List all documents (paginated)
- `GET /api/documents/tree` - Get document hierarchy
- `GET /api/documents/:id` - Get document metadata
- `PATCH /api/documents/:id` - Update document
- `DELETE /api/documents/:id` - Soft delete document

### WebSocket
- `WS /ws/:documentId` - Real-time document collaboration

### Versions
- `GET /api/documents/:id/versions` - Get version history
- `POST /api/documents/:id/restore/:versionId` - Restore to version

## Development

### Running Tests

```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test -- --watch

# Run tests with coverage
npm run test -- --coverage
```

### Linting

```bash
npm run lint
```

### Building

```bash
npm run build
```

## Architecture

### CRDT-based Collaboration

The editor uses Yjs for conflict-free replicated data types (CRDTs), which ensures:
- **Eventual consistency**: All clients converge to the same state
- **Offline support**: Changes are stored locally and synced when reconnected
- **No central coordination**: Conflicts are resolved automatically

### WebSocket Protocol

The WebSocket server implements the Yjs sync protocol:
1. Client connects and sends sync step 1 (state vector)
2. Server responds with sync step 2 (missing updates)
3. Updates are broadcast to all connected clients
4. Awareness protocol handles presence and cursor positions

### Data Persistence

- Document state is stored as encoded Yjs updates in PostgreSQL
- Redis caches document state for faster loading
- IndexedDB provides client-side persistence for offline support
- Automatic version snapshots every 5 minutes

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

MIT
