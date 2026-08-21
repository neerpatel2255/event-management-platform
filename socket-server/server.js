const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on('join-event', (eventId) => {
    socket.join(eventId);
    console.log(`Socket ${socket.id} joined event: ${eventId}`);
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

// Internal webhook for Next.js API routes to broadcast check-ins
app.post('/broadcast-checkin', (req, res) => {
  const { eventId, registrationId, attendeeName, checkedInAt } = req.body;
  
  if (!eventId) {
    return res.status(400).json({ error: 'eventId is required' });
  }

  // Broadcast to all clients in this event's room
  io.to(eventId).emit('checkin', {
    registrationId,
    attendeeName,
    checkedInAt,
  });

  console.log(`Broadcasted checkin for event ${eventId}: ${attendeeName}`);
  return res.json({ success: true });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Socket.io server running on port ${PORT}`);
});
