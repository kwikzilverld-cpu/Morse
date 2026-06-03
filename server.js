const WebSocket = require('ws');

// Use the port assigned by the hosting environment, or default to 3000 locally
const PORT = process.env.PORT || 3000;

// Spin up the WebSocket server
const wss = new WebSocket.Server({ port: PORT });

// --- Server State ---
const MAX_HISTORY = 50;
let messageHistory = [];
const connectedUsers = new Map(); // Maps WebSocket object -> Username string

// Helper function to broadcast the current online users to everyone
function broadcastOnlineUsers() {
    // Get unique usernames, ignoring pending connections
    const users = Array.from(connectedUsers.values()).filter(name => name !== 'CONNECTING...');
    const uniqueUsers = [...new Set(users)]; 
    
    const msg = JSON.stringify({ type: 'users_online', users: uniqueUsers });
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(msg);
        }
    });
}

wss.on('connection', (ws) => {
    console.log('>>> New Operator Linked to Network.');

    // Assign a temporary placeholder until the client sends their username
    connectedUsers.set(ws, "CONNECTING...");

    // 1. Instantly send the new client the message history
    ws.send(JSON.stringify({ type: 'history', messages: messageHistory }));
    
    // 2. Broadcast updated user list
    broadcastOnlineUsers();

    ws.on('message', (message) => {
        try {
            // Better Error Handling: Catch malformed JSON
            const data = JSON.parse(message.toString());

            // Handle Heartbeats (keep-alive)
            if (data.type === "heartbeat") {
                return; 
            }

            // Handle Username Updates
            if (data.type === "user_update") {
                connectedUsers.set(ws, data.user);
                broadcastOnlineUsers();
                return;
            }

            // Handle standard Morse transmissions
            if (data.user && data.word) {
                // Save to server memory
                messageHistory.push(data);
                if (messageHistory.length > MAX_HISTORY) {
                    messageHistory.shift(); // Remove oldest to keep it at 50
                }

                // Broadcast incoming transmission to EVERY connected operator
                // (Including the sender, so they have a guaranteed server-validated echo)
                const broadcastData = JSON.stringify(data);
                wss.clients.forEach((client) => {
                    if (client !== ws && client.readyState === WebSocket.OPEN) {
                         client.send(broadcastData);
                    }
                });
            }
        } catch (error) {
            console.error('<<< Error processing incoming message:', error.message);
        }
    });

    ws.on('close', () => {
        console.log('<<< Operator Disconnected.');
        connectedUsers.delete(ws);
        broadcastOnlineUsers();
    });

    ws.on('error', (error) => {
        console.error('<<< WebSocket Error:', error.message);
        connectedUsers.delete(ws);
        broadcastOnlineUsers();
    });
});

console.log('==================================================');
console.log(` RETRO MORSE WIRELESS COMS RUNNING ON PORT ${PORT}`);
console.log('==================================================');
