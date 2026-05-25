const userSocketMap = new Map();
const socketRefs = new Map();
let ioInstance = null;

const socketManager = {
  // Initialize socket.io instance
  init(io) {
    ioInstance = io;
  },

  // Get io instance safely
  getIO() {
    if (!ioInstance) throw new Error('Socket.io not initialized');
    return ioInstance;
  },

  // Register user ↔ socket mapping
  registerUser(userId, socketId) {
    userSocketMap.set(String(userId), socketId);
  },

  // Store socket reference (optional advanced usage)
  registerSocket(socketId, socket) {
    socketRefs.set(socketId, socket);
  },

  // Remove mapping on disconnect
  removeBySocketId(socketId) {
    for (const [userId, sid] of userSocketMap.entries()) {
      if (sid === socketId) {
        userSocketMap.delete(userId);
        socketRefs.delete(socketId);
        return;
      }
    }
  },

  // Emit to single user (existing functionality unchanged)
  emitToUser(userId, event, data) {
    const io = this.getIO();
    const socketId = userSocketMap.get(String(userId));

    if (socketId) {
      io.to(socketId).emit(event, data);
    }
  },

  // ✅ NEW: Emit to multiple users (FIX for your error)
  // Supports BOTH patterns:
  // 1. emitToUsers(io, userIds, event, data)
  // 2. emitToUsers(userIds, event, data)
  emitToUsers(arg1, arg2, arg3, arg4) {
    let io, userIds, event, data;

    // Detect usage pattern
    if (Array.isArray(arg1)) {
      // Pattern: emitToUsers(userIds, event, data)
      io = this.getIO();
      userIds = arg1;
      event = arg2;
      data = arg3;
    } else {
      // Pattern: emitToUsers(io, userIds, event, data)
      io = arg1 || this.getIO();
      userIds = arg2;
      event = arg3;
      data = arg4;
    }

    if (!Array.isArray(userIds)) return;

    userIds.forEach(userId => {
      const socketId = userSocketMap.get(String(userId));
      if (socketId) {
        io.to(socketId).emit(event, data);
      }
    });
  },

  // Emit to a room
  emitToRoom(room, event, data, excludeSocketId = null) {
    const io = this.getIO();

    if (excludeSocketId) {
      io.to(room).except(excludeSocketId).emit(event, data);
    } else {
      io.to(room).emit(event, data);
    }
  }
};

module.exports = socketManager;