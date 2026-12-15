import express from "express";
import "dotenv/config";
import cors from "cors";
import http from "http";
import { connectDB } from "./lib/db.js";
import userRouter from "./routes/userRoutes.js";
import messageRouter from "./routes/messageRoutes.js";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import Presence from "./models/Presence.js";

// Create Express app and HTTP server
const app = express();
const server = http.createServer(app);

// Initialize socket.io server
export const io = new Server(server, {
  cors: { origin: "*" },
});

// Store every active socket for a user so multiple tabs/devices stay online.
export const userSocketMap = new Map(); // { userId: Set<socketId> }

export const emitToUser = (userId, event, payload) => {
  const socketIds = userSocketMap.get(String(userId));
  if (!socketIds) return;

  socketIds.forEach((socketId) => {
    io.to(socketId).emit(event, payload);
  });
};

const touchPresence = async (userId, socketId) => {
  try {
    await Presence.findOneAndUpdate(
      { userId },
      {
        $addToSet: { socketIds: socketId },
        $set: { lastSeenAt: new Date() },
      },
      { upsert: true, new: true },
    );
  } catch (error) {
    if (error?.code !== 11000) throw error;

    await Presence.findOneAndUpdate(
      { userId },
      {
        $addToSet: { socketIds: socketId },
        $set: { lastSeenAt: new Date() },
      },
    );
  }
};

const removePresence = async (userId, socketId) => {
  const presence = await Presence.findOneAndUpdate(
    { userId },
    { $pull: { socketIds: socketId } },
    { new: true },
  );

  if (presence && presence.socketIds.length === 0) {
    await Presence.deleteOne({
      _id: presence._id,
      socketIds: { $size: 0 },
    });
  }
};

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) {
      throw new Error("Socket authentication required");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = String(decoded.userId);
    next();
  } catch {
    next(new Error("Unauthorized socket connection"));
  }
});

// Socket.io connection handler
io.on("connection", (socket) => {
  const userId = socket.userId;
  console.log("User Connected", userId);

  const socketIds = userSocketMap.get(userId) || new Set();
  socketIds.add(socket.id);
  userSocketMap.set(userId, socketIds);

  touchPresence(userId, socket.id).catch((error) =>
    console.error("Failed to update user presence:", error),
  );

  // Emit online users to all connected clients
  io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));

  socket.on("presenceHeartbeat", () => {
    touchPresence(userId, socket.id).catch((error) =>
      console.error("Failed to update user presence:", error),
    );
  });

  socket.on("disconnect", () => {
    console.log("User Disconnected", userId);
    const activeSocketIds = userSocketMap.get(userId);
    activeSocketIds?.delete(socket.id);

    if (!activeSocketIds || activeSocketIds.size === 0) {
      userSocketMap.delete(userId);
    }
    removePresence(userId, socket.id).catch((error) =>
      console.error("Failed to remove user presence:", error),
    );
    io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));
  });

  socket.on("typing", ({ receiverId, isTyping }) => {
    if (!receiverId) return;

    emitToUser(receiverId, "typing", {
      senderId: userId,
      isTyping: Boolean(isTyping),
    });
  });
});

// Middleware setup
app.use(express.json({ limit: "4mb" }));
app.use(cors());

// Routes setup
app.get("/", (req, res) => {
  res.send("Welcome to Quick Chat API");
});
app.use("/api/status", (req, res) => res.send("Server is live"));

app.use("/api/auth", userRouter);
app.use("/api/messages", messageRouter);

// Connect to MongoDB
await connectDB();

if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 5000;
  server.listen(PORT, () =>
    console.log(
      `Server is running on PORT: ${PORT} => http://localhost:${PORT}/api/status`,
    ),
  );
}

// Export server for Vercel
export default server;
