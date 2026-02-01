import * as Y from 'yjs';
import { prisma } from './database.js';
import {
  cacheDocumentState,
  getCachedDocumentState,
  invalidateDocumentCache,
} from './redis.js';

/**
 * Load document state from database or cache
 */
export async function loadDocument(documentId: string): Promise<Y.Doc> {
  const ydoc = new Y.Doc();

  // Try to get from cache first
  const cachedState = await getCachedDocumentState(documentId);
  if (cachedState) {
    Y.applyUpdate(ydoc, cachedState);
    return ydoc;
  }

  // Load from database
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    select: { content: true },
  });

  if (document?.content) {
    Y.applyUpdate(ydoc, document.content);
    // Update cache
    await cacheDocumentState(documentId, Buffer.from(Y.encodeStateAsUpdate(ydoc)));
  }

  return ydoc;
}

/**
 * Save document state to database
 */
export async function saveDocument(
  documentId: string,
  ydoc: Y.Doc
): Promise<void> {
  const state = Y.encodeStateAsUpdate(ydoc);
  const stateBuffer = Buffer.from(state);

  await prisma.document.update({
    where: { id: documentId },
    data: {
      content: stateBuffer,
      updatedAt: new Date(),
    },
  });

  // Update cache
  await cacheDocumentState(documentId, stateBuffer);
}

/**
 * Create a version snapshot of the document
 */
export async function createVersionSnapshot(
  documentId: string,
  ydoc: Y.Doc,
  createdBy?: string
): Promise<string> {
  const snapshot = Y.encodeStateAsUpdate(ydoc);

  const document = await prisma.document.findUnique({
    where: { id: documentId },
    select: { title: true },
  });

  const version = await prisma.documentVersion.create({
    data: {
      documentId,
      snapshot: Buffer.from(snapshot),
      title: document?.title,
      createdBy,
    },
  });

  return version.id;
}

/**
 * Get document version history
 */
export async function getDocumentVersions(
  documentId: string,
  limit = 50
): Promise<
  Array<{
    id: string;
    title: string | null;
    createdBy: string | null;
    createdAt: Date;
  }>
> {
  return prisma.documentVersion.findMany({
    where: { documentId },
    select: {
      id: true,
      title: true,
      createdBy: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

/**
 * Restore document to a specific version
 */
export async function restoreDocumentVersion(
  documentId: string,
  versionId: string
): Promise<void> {
  const version = await prisma.documentVersion.findUnique({
    where: { id: versionId },
    select: { snapshot: true },
  });

  if (!version) {
    throw new Error('Version not found');
  }

  await prisma.document.update({
    where: { id: documentId },
    data: {
      content: version.snapshot,
      updatedAt: new Date(),
    },
  });

  // Invalidate cache to force reload
  await invalidateDocumentCache(documentId);
}

/**
 * Delete old versions (keep last N versions)
 */
export async function cleanupOldVersions(
  documentId: string,
  keepCount = 100
): Promise<number> {
  const versions = await prisma.documentVersion.findMany({
    where: { documentId },
    orderBy: { createdAt: 'desc' },
    select: { id: true },
  });

  if (versions.length <= keepCount) {
    return 0;
  }

  const versionsToDelete = versions.slice(keepCount);
  const result = await prisma.documentVersion.deleteMany({
    where: {
      id: { in: versionsToDelete.map((v) => v.id) },
    },
  });

  return result.count;
}
