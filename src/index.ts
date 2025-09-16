import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';
import { prisma } from './prisma';
import usersRouter from './routes/users';
import pollsRouter from './routes/polls';
import votesRouter, { attachVoteEmitter } from './routes/votes';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (_req: Request, res: Response) => {
  res.json({
    name: 'PollStream - Real-Time Polling Platform',
    health: '/health',
    baseApi: '/api',
    docs: 'See README.md in the repo root',
  });
});

app.get('/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// API index with endpoint links
app.get('/api', (req: Request, res: Response) => {
  const base = `${req.protocol}://${req.get('host')}`;
  const link = (p: string) => `${base}${p}`;
  const endpoints = [
    { method: 'GET', path: '/health', url: link('/health') },
    { method: 'GET', path: '/api', url: link('/api') },

    { method: 'POST', path: '/api/users', url: link('/api/users'), body: { name: 'string', email: 'string', password: 'string' } },
    { method: 'GET', path: '/api/users', url: link('/api/users') },

    { method: 'POST', path: '/api/polls', url: link('/api/polls'), body: { question: 'string', isPublished: 'boolean?', creatorId: 'number', options: ['string'] } },
    { method: 'GET', path: '/api/polls', url: link('/api/polls') },
    { method: 'GET', path: '/api/polls/:id', url: link('/api/polls/1') },

    { method: 'POST', path: '/api/votes', url: link('/api/votes'), body: { userId: 'number', pollId: 'number', optionId: 'number' } },
  ];
  res.json({ endpoints });
});

app.use('/api/users', usersRouter);
app.use('/api/polls', pollsRouter);
app.use('/api/votes', votesRouter);

// Global error handler
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  // Basic error normalization
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';
  res.status(status).json({ error: message });
});

const port = Number(process.env.PORT || 4000);
const server = http.createServer(app);

// Socket.io setup
const io = new Server(server, {
  cors: {
    origin: '*',
  },
});

io.on('connection', (socket) => {
  // Client joins a room for a specific poll to receive live updates
  socket.on('poll:join', async (payload: { pollId: number }) => {
    const pollRoom = `poll:${payload.pollId}`;
    socket.join(pollRoom);

    // Send current results on join
    try {
      const results = await getPollResults(payload.pollId);
      io.to(pollRoom).emit('poll:update', { pollId: payload.pollId, results });
    } catch (e) {
      // ignore initial send errors
    }
  });

  socket.on('poll:leave', (payload: { pollId: number }) => {
    socket.leave(`poll:${payload.pollId}`);
  });
});

// Allow vote route to emit via socket
attachVoteEmitter(async (pollId: number) => {
  const room = `poll:${pollId}`;
  const results = await getPollResults(pollId);
  io.to(room).emit('poll:update', { pollId, results });
});

async function getPollResults(pollId: number) {
  const options = await prisma.pollOption.findMany({
    where: { pollId },
    select: { id: true, text: true, votes: { select: { id: true } } },
    orderBy: { id: 'asc' },
  });
  return options.map((opt) => ({ optionId: opt.id, text: opt.text, count: opt.votes.length }));
}

server.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Server listening on http://localhost:${port}`);
});


