import { Router } from 'express';
import { prisma } from '../prisma';
import { z } from 'zod';

const router = Router();

const createPollSchema = z.object({
  question: z.string().min(1),
  isPublished: z.boolean().optional().default(false),
  creatorId: z.number().int().positive(),
  options: z.array(z.string().min(1)).min(2),
});

router.post('/', async (req, res, next) => {
  try {
    const { question, isPublished, creatorId, options } = createPollSchema.parse(req.body);
    const poll = await prisma.poll.create({
      data: {
        question,
        isPublished: Boolean(isPublished),
        creatorId,
        options: { create: options.map((text) => ({ text })) },
      },
      include: { options: true },
    });
    res.status(201).json(poll);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (_req, res, next) => {
  try {
    const polls = await prisma.poll.findMany({
      include: { options: true, creator: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(polls);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const poll = await prisma.poll.findUnique({
      where: { id },
      include: { options: true, creator: { select: { id: true, name: true } } },
    });
    if (!poll) return res.status(404).json({ error: 'Poll not found' });
    res.json(poll);
  } catch (err) {
    next(err);
  }
});

export default router;
