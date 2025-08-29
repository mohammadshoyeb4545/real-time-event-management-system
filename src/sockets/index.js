export default function registerSocketHandlers(io) {
    io.on('connection', (socket) => {
        // Client can join a room per-event for scoped updates
        socket.on('room:join', (eventId) => {
            socket.join(`event:${eventId}`);
        });

        // Simple realtime chat in an event room
        socket.on('chat:message', ({ eventId, user, message }) => {
            if (!eventId || !message) return;
            io.to(`event:${eventId}`).emit('chat:message', {
                eventId,
                user,
                message,
                at: new Date().toISOString()
            });
        });

        socket.on('disconnect', () => {
            // No-op for now
        });
    });
}
