import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest';
import * as Y from 'yjs';
import { prisma } from '../services/database.js';
import {
  loadDocument,
  saveDocument,
  createVersionSnapshot,
  getDocumentVersions,
  restoreDocumentVersion,
} from '../services/persistence.js';

// Mock Redis functions
vi.mock('../services/redis.js', () => ({
  cacheDocumentState: vi.fn(),
  getCachedDocumentState: vi.fn().mockResolvedValue(null),
  invalidateDocumentCache: vi.fn(),
}));

describe('Persistence Service', () => {
  let testDocumentId: string;

  beforeEach(async () => {
    // Create a test document
    const doc = await prisma.document.create({
      data: {
        title: 'Test Document',
      },
    });
    testDocumentId = doc.id;
  });

  afterAll(async () => {
    await prisma.documentVersion.deleteMany();
    await prisma.document.deleteMany();
    await prisma.$disconnect();
  });

  describe('loadDocument', () => {
    it('should return an empty Yjs document for new documents', async () => {
      const ydoc = await loadDocument(testDocumentId);
      expect(ydoc).toBeInstanceOf(Y.Doc);
      ydoc.destroy();
    });

    it('should load existing document state', async () => {
      // Save some content first
      const ydoc = new Y.Doc();
      const ytext = ydoc.getText('content');
      ytext.insert(0, 'Hello, World!');
      await saveDocument(testDocumentId, ydoc);
      ydoc.destroy();

      // Load the document
      const loadedDoc = await loadDocument(testDocumentId);
      const loadedText = loadedDoc.getText('content');
      expect(loadedText.toString()).toBe('Hello, World!');
      loadedDoc.destroy();
    });
  });

  describe('saveDocument', () => {
    it('should save document state to database', async () => {
      const ydoc = new Y.Doc();
      const ytext = ydoc.getText('content');
      ytext.insert(0, 'Test content');

      await saveDocument(testDocumentId, ydoc);
      ydoc.destroy();

      // Verify saved in database
      const doc = await prisma.document.findUnique({
        where: { id: testDocumentId },
        select: { content: true },
      });
      expect(doc?.content).toBeDefined();
    });
  });

  describe('Version Management', () => {
    it('should create version snapshots', async () => {
      const ydoc = new Y.Doc();
      const ytext = ydoc.getText('content');
      ytext.insert(0, 'Version 1 content');

      const versionId = await createVersionSnapshot(testDocumentId, ydoc);
      expect(versionId).toBeDefined();
      ydoc.destroy();
    });

    it('should get version history', async () => {
      const ydoc = new Y.Doc();
      const ytext = ydoc.getText('content');

      // Create multiple versions
      ytext.insert(0, 'V1');
      await createVersionSnapshot(testDocumentId, ydoc);

      ytext.insert(2, ' V2');
      await createVersionSnapshot(testDocumentId, ydoc);

      ydoc.destroy();

      const versions = await getDocumentVersions(testDocumentId);
      expect(versions.length).toBe(2);
    });

    it('should restore document to a specific version', async () => {
      const ydoc = new Y.Doc();
      const ytext = ydoc.getText('content');

      // Version 1
      ytext.insert(0, 'Original');
      await saveDocument(testDocumentId, ydoc);
      const versionId = await createVersionSnapshot(testDocumentId, ydoc);

      // Modify
      ytext.delete(0, ytext.length);
      ytext.insert(0, 'Modified');
      await saveDocument(testDocumentId, ydoc);
      ydoc.destroy();

      // Restore to version 1
      await restoreDocumentVersion(testDocumentId, versionId);

      // Verify restored
      const restoredDoc = await loadDocument(testDocumentId);
      const restoredText = restoredDoc.getText('content');
      expect(restoredText.toString()).toBe('Original');
      restoredDoc.destroy();
    });
  });
});
