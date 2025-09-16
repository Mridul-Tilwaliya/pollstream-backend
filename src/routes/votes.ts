import { Router } from 'express';
import { prisma } from '../prisma';
import { z } from 'zod';

const router = Router();

let emitVoteUpdate: ((pollId: number) => Promise<void> | void) | null = null;
export function attachVoteEmitter(emitter: (pollId: number) => Promise<void> | void) {
  emitVoteUpdate = emitter;
}

const voteSchema = z.object({
  userId: z.number().int().positive(),
  pollId: z.number().int().positive(),
  optionId: z.number().int().positive(),
});

router.post('/', async (req, res, next) => {
  try {
    const { userId, pollId, optionId } = voteSchema.parse(req.body);

    // Ensure option belongs to poll
    const option = await prisma.pollOption.findFirst({ where: { id: optionId, pollId } });
    if (!option) return res.status(400).json({ error: 'Option does not belong to poll' });

    // Upsert-like semantics: a user can vote once per poll; update allowed
    const existing = await prisma.vote.findUnique({ where: { userId_pollId: { userId, pollId } } });
    let vote;
    if (existing) {
      vote = await prisma.vote.update({ where: { id: existing.id }, data: { optionId } });
    } else {
      vote = await prisma.vote.create({ data: { userId, pollId, optionId } });
    }

    // Emit real-time update
    if (emitVoteUpdate) {
      await emitVoteUpdate(pollId);
    }

    res.status(201).json(vote);
  } catch (err) {
    next(err);
  }
});

export default router;
