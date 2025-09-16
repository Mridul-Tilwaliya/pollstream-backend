PollStream - Real-Time Polling Platform

A Node.js + Express + PostgreSQL + Prisma backend with Socket.io live updates for poll results. Built for the Move37 Ventures Challenge.

Tech Stack
- Node.js, Express
- PostgreSQL, Prisma ORM
- Socket.io for real-time
- TypeScript, Zod for validation

Quick Start

1) Install
```bash
npm install
```

2) Run PostgreSQL (Docker optional)
```bash
docker compose up -d
```

3) Configure environment
Create `.env` in project root:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/pollstream?schema=public"
PORT=4000
JWT_SECRET="dev_secret_change_me"
```

4) Prisma
```bash
npx prisma generate
npx prisma migrate dev --name init
```

5) Start server
```bash
npm run dev
# or
npm run build && npm start
```
Server: http://localhost:4000

REST API
- POST /api/users – { name, email, password }
- GET /api/users
- POST /api/polls – { question, isPublished?, creatorId, options: string[] }
- GET /api/polls
- GET /api/polls/:id
- POST /api/votes – { userId, pollId, optionId }

Curl examples
Create user:
```bash
curl -s http://localhost:4000/api/users \
 -H "Content-Type: application/json" \
 -d '{"name":"Alice","email":"alice@example.com","password":"password123"}'
```

Create poll:
```bash
curl -s http://localhost:4000/api/polls \
 -H "Content-Type: application/json" \
 -d '{
  "question":"Your favorite language?",
  "isPublished":true,
  "creatorId":1,
  "options":["JavaScript","TypeScript","Python"]
}'
```

Vote:
```bash
curl -s http://localhost:4000/api/votes \
 -H "Content-Type: application/json" \
 -d '{"userId":1,"pollId":1,"optionId":2}'
```

Real-Time (Socket.io)
- Connect to ws://localhost:4000
- Emit `poll:join` with { pollId }
- Receive `poll:update` -> { pollId, results: [{ optionId, text, count }] }
- Emit `poll:leave` with { pollId }

Minimal client:
```html
<script src="https://cdn.socket.io/4.7.5/socket.io.min.js"></script>
<script>
  const socket = io('http://localhost:4000');
  socket.emit('poll:join', { pollId: 1 });
  socket.on('poll:update', (payload) => console.log(payload));
</script>
```

Notes
- Authentication is simplified; pass creatorId/userId.
- Zod validation returns `{ error }` messages.

