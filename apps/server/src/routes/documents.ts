import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../services/database.js';
import { getDocumentVersions, restoreDocumentVersion } from '../services/persistence.js';

// Validation schemas
const createDocumentSchema = z.object({
  title: z.string().max(255).optional().default('Untitled'),
  icon: z.string().optional(),
  parentId: z.string().cuid().optional().nullable(),
});

const updateDocumentSchema = z.object({
  title: z.string().max(255).optional(),
  icon: z.string().optional().nullable(),
  parentId: z.string().cuid().optional().nullable(),
  isArchived: z.boolean().optional(),
});

const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export async function registerDocumentRoutes(fastify: FastifyInstance): Promise<void> {
  // Create a new document
  fastify.post('/api/documents', async (request, reply) => {
    try {
      const body = createDocumentSchema.parse(request.body);

      const document = await prisma.document.create({
        data: {
          title: body.title,
          icon: body.icon,
          parentId: body.parentId,
        },
        select: {
          id: true,
          title: true,
          icon: true,
          parentId: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return reply.status(201).send({
        success: true,
        data: document,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          success: false,
          error: 'Validation error',
          details: error.errors,
        });
      }
      throw error;
    }
  });

  // Get all documents (with pagination)
  fastify.get('/api/documents', async (request, reply) => {
    const query = paginationSchema.parse(request.query);
    const { page, limit } = query;
    const skip = (page - 1) * limit;

    const [documents, total] = await Promise.all([
      prisma.document.findMany({
        where: { isArchived: false },
        select: {
          id: true,
          title: true,
          icon: true,
          parentId: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.document.count({ where: { isArchived: false } }),
    ]);

    return {
      success: true,
      data: documents,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });

  // Get document tree (hierarchical)
  fastify.get('/api/documents/tree', async () => {
    const documents = await prisma.document.findMany({
      where: { isArchived: false },
      select: {
        id: true,
        title: true,
        icon: true,
        parentId: true,
      },
      orderBy: { title: 'asc' },
    });

    // Build tree structure
    interface TreeNode {
      id: string;
      title: string;
      icon: string | null;
      children: TreeNode[];
    }

    const nodesMap = new Map<string, TreeNode>();
    const roots: TreeNode[] = [];

    // Create all nodes
    documents.forEach((doc) => {
      nodesMap.set(doc.id, {
        id: doc.id,
        title: doc.title,
        icon: doc.icon,
        children: [],
      });
    });

    // Build tree
    documents.forEach((doc) => {
      const node = nodesMap.get(doc.id)!;
      if (doc.parentId && nodesMap.has(doc.parentId)) {
        nodesMap.get(doc.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    });

    return {
      success: true,
      data: roots,
    };
  });

  // Get a single document
  fastify.get('/api/documents/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const document = await prisma.document.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        icon: true,
        parentId: true,
        isArchived: true,
        createdAt: true,
        updatedAt: true,
        children: {
          select: {
            id: true,
            title: true,
            icon: true,
          },
        },
      },
    });

    if (!document) {
      return reply.status(404).send({
        success: false,
        error: 'Document not found',
      });
    }

    return {
      success: true,
      data: document,
    };
  });

  // Update a document
  fastify.patch('/api/documents/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      const body = updateDocumentSchema.parse(request.body);

      const document = await prisma.document.update({
        where: { id },
        data: body,
        select: {
          id: true,
          title: true,
          icon: true,
          parentId: true,
          isArchived: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return {
        success: true,
        data: document,
      };
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          success: false,
          error: 'Validation error',
          details: error.errors,
        });
      }
      throw error;
    }
  });

  // Delete a document (soft delete)
  fastify.delete('/api/documents/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    await prisma.document.update({
      where: { id },
      data: { isArchived: true },
    });

    return reply.status(204).send();
  });

  // Permanently delete a document
  fastify.delete('/api/documents/:id/permanent', async (request, reply) => {
    const { id } = request.params as { id: string };

    await prisma.document.delete({
      where: { id },
    });

    return reply.status(204).send();
  });

  // Get document versions
  fastify.get('/api/documents/:id/versions', async (request) => {
    const { id } = request.params as { id: string };
    const versions = await getDocumentVersions(id);

    return {
      success: true,
      data: versions,
    };
  });

  // Restore document to version
  fastify.post('/api/documents/:id/restore/:versionId', async (request, reply) => {
    const { id, versionId } = request.params as { id: string; versionId: string };

    try {
      await restoreDocumentVersion(id, versionId);

      return {
        success: true,
        message: 'Document restored successfully',
      };
    } catch (error) {
      if ((error as Error).message === 'Version not found') {
        return reply.status(404).send({
          success: false,
          error: 'Version not found',
        });
      }
      throw error;
    }
  });

  // Move document (change parent)
  fastify.post('/api/documents/:id/move', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = z.object({
      parentId: z.string().cuid().nullable(),
    }).parse(request.body);

    // Check for circular reference
    if (body.parentId) {
      let currentId: string | null = body.parentId;
      while (currentId) {
        if (currentId === id) {
          return reply.status(400).send({
            success: false,
            error: 'Cannot move document into itself or its descendants',
          });
        }
        const parent: { parentId: string | null } | null = await prisma.document.findUnique({
          where: { id: currentId },
          select: { parentId: true },
        });
        currentId = parent?.parentId ?? null;
      }
    }

    const document = await prisma.document.update({
      where: { id },
      data: { parentId: body.parentId },
      select: {
        id: true,
        title: true,
        parentId: true,
      },
    });

    return {
      success: true,
      data: document,
    };
  });

  // Duplicate document
  fastify.post('/api/documents/:id/duplicate', async (request) => {
    const { id } = request.params as { id: string };

    const original = await prisma.document.findUnique({
      where: { id },
      select: {
        title: true,
        icon: true,
        parentId: true,
        content: true,
      },
    });

    if (!original) {
      throw new Error('Document not found');
    }

    const duplicate = await prisma.document.create({
      data: {
        title: `${original.title} (Copy)`,
        icon: original.icon,
        parentId: original.parentId,
        content: original.content,
      },
      select: {
        id: true,
        title: true,
        icon: true,
        parentId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return {
      success: true,
      data: duplicate,
    };
  });
}
