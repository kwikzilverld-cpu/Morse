const WebSocket = require('ws');

// Use the port assigned by the hosting environment, or default to 3000 locally
const PORT = process.env.PORT || 3000;

// Spin up the WebSocket server
const wss = new WebSocket.Server({ port: PORT });

wss.on('connection', (ws) => {
    console.log('>>> New Operator Linked to Network.');

    ws.on('message', (message) => {
        // Broadcast incoming transmissions to every connected operator
        wss.clients.forEach((client) => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
                client.send(message.toString());
            }
        });
    });

    ws.on('close', () => {
        console.log('<<< Operator Disconnected.');
    });
});

console.log('==================================================');
console.log(` RETRO MORSE WIRELESS COMS RUNNING ON PORT ${PORT}`);
console.log('==================================================');