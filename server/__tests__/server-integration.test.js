// Integration test for server startup
const http = require('http');

describe('Server Integration', () => {
    let server;
    let gameServer;
    
    beforeAll((done) => {
        // Start the server for testing
        const express = require('express');
        const socketIo = require('socket.io');
        const GameServer = require('../game-server');
        
        const app = express();
        server = http.createServer(app);
        const io = socketIo(server);
        
        gameServer = new GameServer(io);
        
        app.get('/api/status', (req, res) => {
            res.json({
                status: 'running',
                players: gameServer.getPlayerCount(),
                rooms: gameServer.getRoomCount()
            });
        });
        
        server.listen(0, () => { // Use port 0 for random available port
            done();
        });
    });
    
    afterAll((done) => {
        // Clean up gameServer first
        if (gameServer && gameServer.destroy) {
            gameServer.destroy();
        }
        
        // Then close the server
        if (server) {
            server.close(() => {
                done();
            });
        } else {
            done();
        }
    });
    
    test('should respond to status endpoint', (done) => {
        const port = server.address().port;
        
        http.get(`http://localhost:${port}/api/status`, (res) => {
            let data = '';
            
            res.on('data', (chunk) => {
                data += chunk;
            });
            
            res.on('end', () => {
                const response = JSON.parse(data);
                expect(response.status).toBe('running');
                expect(response.players).toBe(0);
                expect(response.rooms).toBe(1);
                done();
            });
        }).on('error', (err) => {
            done(err);
        });
    });
});