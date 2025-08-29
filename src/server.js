import http from "http";
import { Server } from "socket.io";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import registerSocketHandlers from "./sockets/index.js";
import dotenv from "dotenv";

dotenv.config();

const PORT = process.env.PORT || 4000;

await connectDB();

const server = http.createServer(app);

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN?.split(",") || "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  },
});

registerSocketHandlers(io);

server.listen(PORT, () => {
  console.log(`✅ Server listening on http://localhost:${PORT}`);
});

// Export for tests or other modules
export { io };
