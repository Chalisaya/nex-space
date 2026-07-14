const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { ExpressPeerServer } = require('peer');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());

const server = http.createServer(app);

// PeerJS Server setup
const peerServer = ExpressPeerServer(server, {
  debug: true,
  path: '/'
});
app.use('/peerjs', peerServer);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// =========================================================================
// Phase 7: Room Management
// =========================================================================
const ROOMS_FILE = path.join(__dirname, 'rooms.json');
let rooms = {};
try {
  if (fs.existsSync(ROOMS_FILE)) {
    rooms = JSON.parse(fs.readFileSync(ROOMS_FILE, 'utf8'));
  }
} catch (err) {
  console.error("Error loading rooms:", err);
}

function saveRooms() {
  fs.writeFileSync(ROOMS_FILE, JSON.stringify(rooms, null, 2));
}

function generateRoomId() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let id = '';
  for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
}

// Per-room state
const roomPlayers = {};      // roomPlayers[roomId] = { socketId: playerObj }
const roomProximity = {};     // roomProximity[roomId] = { socketId: Set<socketId> }
const roomChatHistory = {};   // roomChatHistory[roomId] = []
const MAX_CHAT_HISTORY = 50;
const PROXIMITY_THRESHOLD = 150;

// Phase 6: Persistent Desks (now per-room)
const DESKS_FILE = path.join(__dirname, 'desks.json');
let allDesks = {};  // allDesks[roomId] = { deskId: ownerName }
try {
  if (fs.existsSync(DESKS_FILE)) {
    allDesks = JSON.parse(fs.readFileSync(DESKS_FILE, 'utf8'));
  }
} catch (err) {
  console.error("Error loading desks:", err);
}

function saveDesks() {
  fs.writeFileSync(DESKS_FILE, JSON.stringify(allDesks, null, 2));
}

function checkProximity(roomId, id1, id2) {
  const players = roomPlayers[roomId];
  if (!players) return false;
  const p1 = players[id1];
  const p2 = players[id2];
  if (!p1 || !p2) return false;

  if (p1.zoneId !== p2.zoneId) return false;
  if (p1.zoneId && p1.zoneId !== 'public') return true;

  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  const dist = Math.sqrt(dx*dx + dy*dy);
  return dist <= PROXIMITY_THRESHOLD;
}

function updateProximityForPlayer(roomId, socketId) {
  if (!roomProximity[roomId]) roomProximity[roomId] = {};
  if (!roomProximity[roomId][socketId]) roomProximity[roomId][socketId] = new Set();
  
  const players = roomPlayers[roomId] || {};
  Object.keys(players).forEach(otherId => {
    if (socketId === otherId) return;

    if (!roomProximity[roomId][otherId]) roomProximity[roomId][otherId] = new Set();

    const shouldBeConnected = checkProximity(roomId, socketId, otherId);
    const isConnected = roomProximity[roomId][socketId].has(otherId);

    if (shouldBeConnected && !isConnected) {
      roomProximity[roomId][socketId].add(otherId);
      roomProximity[roomId][otherId].add(socketId);
      io.to(socketId).emit('peerConnect', otherId);
      io.to(otherId).emit('peerConnect', socketId);
    } else if (!shouldBeConnected && isConnected) {
      roomProximity[roomId][socketId].delete(otherId);
      roomProximity[roomId][otherId].delete(socketId);
      io.to(socketId).emit('peerDisconnect', otherId);
      io.to(otherId).emit('peerDisconnect', socketId);
    }
  });
}

// Map socket to room
const socketRoom = {};  // socketRoom[socketId] = roomId

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // =========================================================================
  // Phase 7: Create Room
  // =========================================================================
  socket.on('createRoom', (data) => {
    const size = data?.size || 'M';
    let roomId = generateRoomId();
    // Ensure unique
    while (rooms[roomId]) roomId = generateRoomId();

    rooms[roomId] = {
      id: roomId,
      officeSize: size,
      adminId: socket.id,
      createdAt: Date.now()
    };
    saveRooms();

    roomPlayers[roomId] = {};
    roomProximity[roomId] = {};
    roomChatHistory[roomId] = [];
    if (!allDesks[roomId]) allDesks[roomId] = {};

    socket.emit('roomCreated', { roomId, officeSize: size });
    console.log(`Room created: ${roomId} (size: ${size}) by ${socket.id}`);
  });

  // =========================================================================
  // Phase 7: Join Room
  // =========================================================================
  socket.on('joinRoom', (data) => {
    const roomId = (data?.roomId || '').toLowerCase().trim();
    const room = rooms[roomId];
    if (!room) {
      socket.emit('roomError', { message: 'Room not found. Please check the room code.' });
      return;
    }

    const name = (data?.name || 'Guest').slice(0, 24);
    const shirtColor = data?.shirtColor || '#1976d2';

    // Join socket.io room for scoped broadcast
    socket.join(roomId);
    socketRoom[socket.id] = roomId;

    if (!roomPlayers[roomId]) roomPlayers[roomId] = {};
    if (!roomProximity[roomId]) roomProximity[roomId] = {};
    if (!roomChatHistory[roomId]) roomChatHistory[roomId] = [];
    if (!allDesks[roomId]) allDesks[roomId] = {};

    roomPlayers[roomId][socket.id] = {
      id: socket.id,
      x: 12 * 32,
      y: 12 * 32,
      direction: 'down',
      shirtColor,
      name,
      zoneId: 'public',
      joined: true
    };
    roomProximity[roomId][socket.id] = new Set();

    // Send room info
    socket.emit('roomJoined', {
      roomId,
      officeSize: room.officeSize
    });

    // Send current state to joining player
    socket.emit('currentPlayers', roomPlayers[roomId]);
    socket.to(roomId).emit('newPlayer', roomPlayers[roomId][socket.id]);

    // Send chat history and desks
    socket.emit('chatHistory', roomChatHistory[roomId]);
    socket.emit('desksUpdated', allDesks[roomId]);

    // Proximity
    updateProximityForPlayer(roomId, socket.id);

    console.log(`${name} joined room ${roomId}`);
  });

  // =========================================================================
  // Profile updates
  // =========================================================================
  socket.on('updateProfile', (profile) => {
    const roomId = socketRoom[socket.id];
    if (!roomId || !roomPlayers[roomId]?.[socket.id]) return;

    if (profile.name) roomPlayers[roomId][socket.id].name = profile.name.slice(0, 24);
    if (profile.shirtColor) roomPlayers[roomId][socket.id].shirtColor = profile.shirtColor;

    io.to(roomId).emit('profileUpdated', {
      id: socket.id,
      name: roomPlayers[roomId][socket.id].name,
      shirtColor: roomPlayers[roomId][socket.id].shirtColor
    });
  });

  socket.on('requestCurrentPlayers', () => {
    const roomId = socketRoom[socket.id];
    if (roomId && roomPlayers[roomId]) {
      socket.emit('currentPlayers', roomPlayers[roomId]);
    }
  });

  // =========================================================================
  // Movement
  // =========================================================================
  socket.on('playerMovement', (movementData) => {
    const roomId = socketRoom[socket.id];
    if (!roomId || !roomPlayers[roomId]?.[socket.id]) return;

    roomPlayers[roomId][socket.id].x = movementData.x;
    roomPlayers[roomId][socket.id].y = movementData.y;
    roomPlayers[roomId][socket.id].direction = movementData.direction;
    roomPlayers[roomId][socket.id].zoneId = movementData.zoneId || 'public';

    socket.to(roomId).emit('playerMoved', roomPlayers[roomId][socket.id]);
    updateProximityForPlayer(roomId, socket.id);
  });

  socket.on('playerEmote', (emoteData) => {
    const roomId = socketRoom[socket.id];
    if (roomId) {
      socket.to(roomId).emit('playerEmote', { id: socket.id, emote: emoteData.emote });
    }
  });

  // Phase 6: Claim Desk (now per-room)
  socket.on('claimDesk', (deskId) => {
    const roomId = socketRoom[socket.id];
    if (!roomId || !roomPlayers[roomId]?.[socket.id]) return;
    const playerName = roomPlayers[roomId][socket.id].name;
    if (!allDesks[roomId]) allDesks[roomId] = {};
    
    // Check if this desk is already claimed
    if (allDesks[roomId][deskId]) {
      socket.emit('deskError', { message: `This desk is already claimed by ${allDesks[roomId][deskId]}` });
      return;
    }
    
    // Check if the player already owns a desk
    const existingDesk = Object.entries(allDesks[roomId]).find(([, owner]) => owner === playerName);
    if (existingDesk) {
      // Release old desk and claim new one
      delete allDesks[roomId][existingDesk[0]];
    }
    
    allDesks[roomId][deskId] = playerName;
    saveDesks();
    io.to(roomId).emit('desksUpdated', allDesks[roomId]);
  });

  // =========================================================================
  // Screen Sharing (per-room)
  // =========================================================================
  socket.on('screenShareStarted', () => {
    const roomId = socketRoom[socket.id];
    if (roomId) {
      socket.to(roomId).emit('screenShareStarted', { id: socket.id });
    }
  });

  socket.on('screenShareStopped', () => {
    const roomId = socketRoom[socket.id];
    if (roomId) {
      socket.to(roomId).emit('screenShareStopped', { id: socket.id });
    }
  });

  // =========================================================================
  // Chat messages (per-room)
  // =========================================================================
  socket.on('chatMessage', (msg) => {
    const roomId = socketRoom[socket.id];
    if (!roomId || !roomPlayers[roomId]?.[socket.id]) return;
    const chatMsg = {
      id: socket.id,
      name: roomPlayers[roomId][socket.id].name,
      text: (msg.text || '').slice(0, 200),
      timestamp: Date.now()
    };
    if (!roomChatHistory[roomId]) roomChatHistory[roomId] = [];
    roomChatHistory[roomId].push(chatMsg);
    if (roomChatHistory[roomId].length > MAX_CHAT_HISTORY) roomChatHistory[roomId].shift();
    
    io.to(roomId).emit('chatMessage', chatMsg);
  });

  // =========================================================================
  // Disconnect
  // =========================================================================
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    const roomId = socketRoom[socket.id];

    if (roomId) {
      // Clean up proximity
      if (roomProximity[roomId]?.[socket.id]) {
        roomProximity[roomId][socket.id].forEach(otherId => {
          if (roomProximity[roomId]?.[otherId]) {
            roomProximity[roomId][otherId].delete(socket.id);
            io.to(otherId).emit('peerDisconnect', socket.id);
          }
        });
        delete roomProximity[roomId][socket.id];
      }

      // Remove from room players
      if (roomPlayers[roomId]) {
        delete roomPlayers[roomId][socket.id];
      }

      io.to(roomId).emit('playerDisconnected', socket.id);
      delete socketRoom[socket.id];
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Socket.io + PeerJS server running on port ${PORT}`);
});
