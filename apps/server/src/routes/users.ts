import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../services/database.js';
import { generateUserColor } from '@realtime-collab/shared';

// Validation schemas
const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().max(100).optional(),
  avatar: z.string().url().optional(),
});

const updateUserSchema = z.object({
  name: z.string().max(100).optional(),
  avatar: z.string().url().optional().nullable(),
});

export async function registerUserRoutes(fastify: FastifyInstance): Promise<void> {
  // Create or get user (for demo/testing without full auth)
  fastify.post('/api/users', async (request, reply) => {
    try {
      const body = createUserSchema.parse(request.body);

      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: { email: body.email },
        select: {
          id: true,
          email: true,
          name: true,
          avatar: true,
          color: true,
        },
      });

      if (existingUser) {
        return {
          success: true,
          data: existingUser,
        };
      }

      // Create new user
      const user = await prisma.user.create({
        data: {
          email: body.email,
          name: body.name,
          avatar: body.avatar,
          color: generateUserColor(),
        },
        select: {
          id: true,
          email: true,
          name: true,
          avatar: true,
          color: true,
        },
      });

      return reply.status(201).send({
        success: true,
        data: user,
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

  // Get user by ID
  fastify.get('/api/users/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        color: true,
        createdAt: true,
      },
    });

    if (!user) {
      return reply.status(404).send({
        success: false,
        error: 'User not found',
      });
    }

    return {
      success: true,
      data: user,
    };
  });

  // Update user
  fastify.patch('/api/users/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      const body = updateUserSchema.parse(request.body);

      const user = await prisma.user.update({
        where: { id },
        data: body,
        select: {
          id: true,
          email: true,
          name: true,
          avatar: true,
          color: true,
        },
      });

      return {
        success: true,
        data: user,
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

  // Get user's documents
  fastify.get('/api/users/:id/documents', async (request) => {
    const { id } = request.params as { id: string };

    const documents = await prisma.document.findMany({
      where: {
        OR: [
          { ownerId: id },
          {
            permissions: {
              some: { userId: id },
            },
          },
        ],
        isArchived: false,
      },
      select: {
        id: true,
        title: true,
        icon: true,
        updatedAt: true,
        permissions: {
          where: { userId: id },
          select: { role: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return {
      success: true,
      data: documents.map((doc) => ({
        ...doc,
        role: doc.permissions[0]?.role ?? 'OWNER',
        permissions: undefined,
      })),
    };
  });
}
