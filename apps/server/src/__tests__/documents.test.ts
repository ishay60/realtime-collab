import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import Fastify, { FastifyInstance } from 'fastify';
import { registerDocumentRoutes } from '../routes/documents.js';
import { prisma } from '../services/database.js';

describe('Document Routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = Fastify();
    await registerDocumentRoutes(app);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    // Clean up documents before each test
    await prisma.document.deleteMany();
  });

  describe('POST /api/documents', () => {
    it('should create a new document with default title', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/documents',
        payload: {},
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data.title).toBe('Untitled');
      expect(body.data.id).toBeDefined();
    });

    it('should create a document with custom title', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/documents',
        payload: { title: 'My Document' },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.data.title).toBe('My Document');
    });

    it('should create a child document', async () => {
      // Create parent document
      const parentResponse = await app.inject({
        method: 'POST',
        url: '/api/documents',
        payload: { title: 'Parent' },
      });
      const parent = JSON.parse(parentResponse.body).data;

      // Create child document
      const response = await app.inject({
        method: 'POST',
        url: '/api/documents',
        payload: { title: 'Child', parentId: parent.id },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.data.parentId).toBe(parent.id);
    });
  });

  describe('GET /api/documents', () => {
    it('should return empty list when no documents exist', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/documents',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data).toEqual([]);
    });

    it('should return list of documents', async () => {
      // Create some documents
      await app.inject({
        method: 'POST',
        url: '/api/documents',
        payload: { title: 'Doc 1' },
      });
      await app.inject({
        method: 'POST',
        url: '/api/documents',
        payload: { title: 'Doc 2' },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/documents',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.length).toBe(2);
    });

    it('should support pagination', async () => {
      // Create 25 documents
      for (let i = 0; i < 25; i++) {
        await app.inject({
          method: 'POST',
          url: '/api/documents',
          payload: { title: `Doc ${i}` },
        });
      }

      const response = await app.inject({
        method: 'GET',
        url: '/api/documents?page=1&limit=10',
      });

      const body = JSON.parse(response.body);
      expect(body.data.length).toBe(10);
      expect(body.pagination.total).toBe(25);
      expect(body.pagination.totalPages).toBe(3);
    });
  });

  describe('GET /api/documents/:id', () => {
    it('should return a document by ID', async () => {
      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/documents',
        payload: { title: 'Test Document' },
      });
      const created = JSON.parse(createResponse.body).data;

      const response = await app.inject({
        method: 'GET',
        url: `/api/documents/${created.id}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.id).toBe(created.id);
      expect(body.data.title).toBe('Test Document');
    });

    it('should return 404 for non-existent document', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/documents/non-existent-id',
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('PATCH /api/documents/:id', () => {
    it('should update document title', async () => {
      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/documents',
        payload: { title: 'Original Title' },
      });
      const created = JSON.parse(createResponse.body).data;

      const response = await app.inject({
        method: 'PATCH',
        url: `/api/documents/${created.id}`,
        payload: { title: 'Updated Title' },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.title).toBe('Updated Title');
    });
  });

  describe('DELETE /api/documents/:id', () => {
    it('should soft delete a document', async () => {
      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/documents',
        payload: { title: 'To Delete' },
      });
      const created = JSON.parse(createResponse.body).data;

      const response = await app.inject({
        method: 'DELETE',
        url: `/api/documents/${created.id}`,
      });

      expect(response.statusCode).toBe(204);

      // Document should not appear in list
      const listResponse = await app.inject({
        method: 'GET',
        url: '/api/documents',
      });
      const body = JSON.parse(listResponse.body);
      expect(body.data.find((d: { id: string }) => d.id === created.id)).toBeUndefined();
    });
  });

  describe('GET /api/documents/tree', () => {
    it('should return hierarchical document structure', async () => {
      // Create parent
      const parentResponse = await app.inject({
        method: 'POST',
        url: '/api/documents',
        payload: { title: 'Parent' },
      });
      const parent = JSON.parse(parentResponse.body).data;

      // Create child
      await app.inject({
        method: 'POST',
        url: '/api/documents',
        payload: { title: 'Child', parentId: parent.id },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/documents/tree',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.length).toBe(1);
      expect(body.data[0].title).toBe('Parent');
      expect(body.data[0].children.length).toBe(1);
      expect(body.data[0].children[0].title).toBe('Child');
    });
  });
});
