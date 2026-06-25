// ───────────────────────────────────────────────────────────────
//  SERVER  (Node.js + Express + Socket.IO)
//  Ye "io" wala side hai — yahan SAARE clients ka group hota hai.
// ───────────────────────────────────────────────────────────────

import express from 'express';
import { Server } from 'socket.io';
import { createServer } from 'node:http';
import cors from 'cors';

const app = express();
const PORT = 3000;

// Express ko ek raw HTTP server me wrap karte hain.
// Socket.IO ko isi HTTP server ki zaroorat hoti hai (Express app ki nahi).
const server = createServer(app);

// Socket.IO server banao. "io" = poora server / saare clients.
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5173', // Vite client yahan chalta hai
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.use(cors());

// ───────────────────────────────────────────────────────────────
//  io.on("connection")  ← ye SPECIAL hai.
//  Jab bhi koi naya client connect hota hai, ye chalta hai aur
//  hume us EK client ka "socket" object deta hai.
//
//  io     = saare users
//  socket = sirf abhi-jo-juda wahi ek user
// ───────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log('✅ User connected:', socket.id);

  // socket.emit  → sirf ISI ek user ko bhejo (private welcome)
  socket.emit('welcome', `Welcome! Your id is ${socket.id}`);

  // ── Step 1: user apna naam ("join") bhejta hai ──
  socket.on('join', (username) => {
    // Is socket ke saath naam yaad rakh lo (per-connection storage)
    socket.data.username = username;

    // socket.broadcast.emit → bhejne wale ko CHHOD ke baaki SABKO
    // (khud ko "tum aaye" notification ki zaroorat nahi)
    socket.broadcast.emit('notice', `${username} chat me aaya 👋`);
  });

  // ── Step 2: user message bhejta hai ──
  socket.on('message', (text) => {
    const payload = {
      id: socket.id,                                  // kis user ne bheja
      user: socket.data.username || 'Anonymous',
      text,
      time: new Date().toLocaleTimeString(),
    };

    // io.emit → SABKO bhejo (bhejne wale samet) taaki sabki screen pe dikhe
    io.emit('receive', payload);
  });

  // ── Step 3: user chala jaata hai (tab band / refresh) ──
  // "disconnect" Socket.IO ka built-in event hai.
  socket.on('disconnect', () => {
    console.log('❌ User disconnected:', socket.id);
    if (socket.data.username) {
      socket.broadcast.emit('notice', `${socket.data.username} chat se chala gaya 👋`);
    }
  });
});

app.get('/health', (req, res) => {
  res.send('Server is running fine');
});

server.listen(PORT, () => {
  console.log(`Server is running at PORT ${PORT}`);
});
