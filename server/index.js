// Browser FPS Game - Server Entry Point
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

// Import game server components
const GameServer = require('./game-server');
const GameRoom = require('./game-room');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const PORT = process.env.PORT || 8080;

// Initialize game server
const gameServer = new GameServer(io);

// Express middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '../dist')));

// API routes
app.get('/api/status', (req, res) => {
    res.json({
        status: 'running',
        players: gameServer.getPlayerCount(),
        rooms: gameServer.getRoomCount()
    });
});

// Serve main game page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../dist/index.html'));
});

// Start the server
server.listen(PORT, () => {
    
    
});