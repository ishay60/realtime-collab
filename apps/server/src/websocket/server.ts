import type { FastifyInstance } from 'fastify';
import type { WebSocket } from 'ws';
import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';
import { loadDocument, saveDocument, createVersionSnapshot } from '../services/persistence.js';
import { publishDocumentUpdate, subscribeToDocumentUpdates } from '../services/redis.js';

// Message types
const messageSync = 0;
const messageAwareness = 1;

// Store for active documents and connections
interface DocumentRoom {
  doc: Y.Doc;
  awareness: awarenessProtocol.Awareness;
  connections: Set<WebSocket>;
  saveTimeout: NodeJS.Timeout | null;
  lastSaved: Date;
}

const documentRooms = new Map<string, DocumentRoom>();

// Debounce save interval (2 seconds)
const SAVE_DEBOUNCE_MS = 2000;

// Version snapshot interval (5 minutes)
const VERSION_SNAPSHOT_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Get or create a document room
 */
async function getOrCreateRoom(documentId: string): Promise<DocumentRoom> {
  let room = documentRooms.get(documentId);

  if (!room) {
    const doc = await loadDocument(documentId);
    const awareness = new awarenessProtocol.Awareness(doc);

    room = {
      doc,
      awareness,
      connections: new Set(),
      saveTimeout: null,
      lastSaved: new Date(),
    };

    // Listen for document updates
    doc.on('update', (update: Uint8Array, origin: unknown) => {
      if (origin !== 'remote') {
        // Broadcast to all connections
        const encoder = encoding.createEncoder();
        encoding.writeVarUint(encoder, messageSync);
        syncProtocol.writeUpdate(encoder, update);
        const message = encoding.toUint8Array(encoder);

        room!.connections.forEach((conn) => {
          if (conn.readyState === conn.OPEN) {
            conn.send(message);
          }
        });

        // Publish to Redis for cross-instance communication
        publishDocumentUpdate(documentId, Buffer.from(update));

        // Schedule save with debounce
        scheduleSave(documentId, room!);
      }
    });

    // Listen for awareness updates
    awareness.on('update', ({ added, updated, removed }: { added: number[]; updated: number[]; removed: number[] }) => {
      const changedClients = added.concat(updated).concat(removed);
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, messageAwareness);
      encoding.writeVarUint8Array(
        encoder,
        awarenessProtocol.encodeAwarenessUpdate(awareness, changedClients)
      );
      const message = encoding.toUint8Array(encoder);

      room!.connections.forEach((conn) => {
        if (conn.readyState === conn.OPEN) {
          conn.send(message);
        }
      });
    });

    // Subscribe to Redis updates from other instances
    subscribeToDocumentUpdates(documentId, (update) => {
      Y.applyUpdate(doc, update, 'remote');
    });

    documentRooms.set(documentId, room);
  }

  return room;
}

/**
 * Schedule document save with debounce
 */
function scheduleSave(documentId: string, room: DocumentRoom): void {
  if (room.saveTimeout) {
    clearTimeout(room.saveTimeout);
  }

  room.saveTimeout = setTimeout(async () => {
    try {
      await saveDocument(documentId, room.doc);
      room.lastSaved = new Date();

      // Create version snapshot if enough time has passed
      const timeSinceLastVersion = Date.now() - room.lastSaved.getTime();
      if (timeSinceLastVersion >= VERSION_SNAPSHOT_INTERVAL_MS) {
        await createVersionSnapshot(documentId, room.doc);
      }
    } catch (error) {
      console.error(`Failed to save document ${documentId}:`, error);
    }
  }, SAVE_DEBOUNCE_MS);
}

/**
 * Handle WebSocket message
 */
function handleMessage(
  conn: WebSocket,
  room: DocumentRoom,
  message: Uint8Array
): void {
  const decoder = decoding.createDecoder(message);
  const messageType = decoding.readVarUint(decoder);

  switch (messageType) {
    case messageSync: {
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, messageSync);
      syncProtocol.readSyncMessage(decoder, encoder, room.doc, conn);

      // Only reply when readSyncMessage wrote something after the type byte
      if (encoding.length(encoder) > 1) {
        conn.send(encoding.toUint8Array(encoder));
      }
      break;
    }

    case messageAwareness:
      awarenessProtocol.applyAwarenessUpdate(
        room.awareness,
        decoding.readVarUint8Array(decoder),
        conn
      );
      break;

    default:
      console.warn('Unknown message type:', messageType);
  }
}

/**
 * Clean up when connection closes
 */
function handleClose(
  conn: WebSocket,
  room: DocumentRoom,
  documentId: string
): void {
  room.connections.delete(conn);

  // Remove awareness state for this connection
  if (room.awareness.getLocalState() !== null) {
    awarenessProtocol.removeAwarenessStates(
      room.awareness,
      [room.doc.clientID],
      null
    );
  }

  // Clean up empty rooms
  if (room.connections.size === 0) {
    // Save document before cleanup
    if (room.saveTimeout) {
      clearTimeout(room.saveTimeout);
    }
    saveDocument(documentId, room.doc).catch((error) => {
      console.error(`Failed to save document ${documentId} on cleanup:`, error);
    });

    room.doc.destroy();
    room.awareness.destroy();
    documentRooms.delete(documentId);
  }
}

/**
 * Setup WebSocket server for document collaboration
 */
export async function setupWebSocketServer(fastify: FastifyInstance): Promise<void> {
  fastify.get('/ws/:documentId', { websocket: true }, async (connection, request) => {
    // @fastify/websocket v8 passes a stream wrapper; the ws socket is on .socket
    const socket: WebSocket = connection.socket;
    const { documentId } = request.params as { documentId: string };

    try {
      const room = await getOrCreateRoom(documentId);
      room.connections.add(socket);

      // Send initial sync step 1
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, messageSync);
      syncProtocol.writeSyncStep1(encoder, room.doc);
      socket.send(encoding.toUint8Array(encoder));

      // Send current awareness states
      const awarenessEncoder = encoding.createEncoder();
      encoding.writeVarUint(awarenessEncoder, messageAwareness);
      encoding.writeVarUint8Array(
        awarenessEncoder,
        awarenessProtocol.encodeAwarenessUpdate(
          room.awareness,
          Array.from(room.awareness.getStates().keys())
        )
      );
      socket.send(encoding.toUint8Array(awarenessEncoder));

      // Handle incoming messages
      socket.on('message', (data: Buffer | ArrayBuffer | Buffer[]) => {
        try {
          const message = data instanceof Buffer
            ? new Uint8Array(data)
            : new Uint8Array(data as ArrayBuffer);
          handleMessage(socket, room, message);
        } catch (error) {
          console.error('Error handling WebSocket message:', error);
        }
      });

      // Handle connection close
      socket.on('close', () => {
        handleClose(socket, room, documentId);
      });

      // Handle errors
      socket.on('error', (error) => {
        console.error('WebSocket error:', error);
        handleClose(socket, room, documentId);
      });

    } catch (error) {
      console.error('Failed to setup WebSocket connection:', error);
      socket.close(1011, 'Internal server error');
    }
  });
}

/**
 * Get room statistics (for monitoring)
 */
export function getRoomStats(): {
  totalRooms: number;
  totalConnections: number;
  rooms: Array<{ documentId: string; connections: number; lastSaved: Date }>;
} {
  const rooms: Array<{ documentId: string; connections: number; lastSaved: Date }> = [];
  let totalConnections = 0;

  documentRooms.forEach((room, documentId) => {
    rooms.push({
      documentId,
      connections: room.connections.size,
      lastSaved: room.lastSaved,
    });
    totalConnections += room.connections.size;
  });

  return {
    totalRooms: documentRooms.size,
    totalConnections,
    rooms,
  };
}
