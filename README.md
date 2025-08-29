# Real-Time Event Management API


A Node.js + Express + MongoDB backend for organizing, joining, and managing events (meetups, webinars, parties) with real-time updates via Socket.IO.


## Quick Start


1. Clone project and install deps


```bash
npm i
```


2. Create `.env` from `.env.example` and fill values


3. Start the API


```bash
npm run dev
```


API: http://localhost:$PORT


Socket.IO endpoint is the same origin.


## Auth Endpoints
- POST /api/auth/register { name, email, password }
- POST /api/auth/login { email, password }


## Event Endpoints
- POST /api/events (auth) — create
- GET /api/events — list & search
- GET /api/events/:id — details
- PATCH /api/events/:id (auth organizer) — update
- DELETE /api/events/:id (auth organizer) — delete
- POST /api/events/:id/join (auth) — join/waitlist
- POST /api/events/:id/leave (auth) — cancel
- GET /api/events/:id/attendees (auth) — attendees
- POST /api/events/:id/checkin/:userId (auth organizer) — check-in


## Registrations
- GET /api/registrations/me (auth) — my registrations


## Minimal Client Socket Usage
```js
import { io } from 'socket.io-client';
const socket = io('http://localhost:4000');
socket.emit('room:join', eventId);
socket.on('event:updated', console.log);
socket.on('chat:message', console.log);


function sendChat(eventId, user, message){
socket.emit('chat:message', { eventId, user, message });
}
```

What is eventId?

eventId is the MongoDB _id of an Event document.


## Notes
- Capacity enforcement: users beyond capacity get `waitlisted`.
- Indexes: text index on events for simple search.
- Security: JWT-based auth; add rate limiting, validation, and production CORS as needed.
*/