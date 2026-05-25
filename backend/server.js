const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const helmet = require('helmet');
const { Server } = require('socket.io');
const socketManager = require('./utils/socketManager');
const userRoutes = require('./routes/users');

dotenv.config();

// Import routes
const authRoutes = require('./routes/auth');
const issueRoutes = require('./routes/issues');
const adminRoutes = require('./routes/admin');
const notificationRoutes = require('./routes/notifications');
const passwordResetRoutes = require('./routes/PasswordReset');
const commentRoutes = require('./routes/comments');

const app = express();
const server = http.createServer(app);

// Socket.io setup
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  }
});

app.set('io', io);
socketManager.init(io);

io.on('connection', (socket) => {
  socketManager.registerSocket(socket.id, socket);

  // FIX: store userId + username on the socket object so typing events
  // can broadcast them. Previously socket.userId was always undefined.
  socket.on('register', async (userId) => {
    if (!userId) return;
    socketManager.registerUser(userId, socket.id);
    socket.userId = String(userId);
    try {
      const User = require('./models/User');
      const user = await User.findById(userId).select('name').lean();
      if (user) socket.username = user.name;
    } catch (e) {
      // Non-critical — typing indicator will show without a name
    }
  });

  socket.on('join-room', (room) => {
    socket.join(room);
  });

  socket.on('leave-room', (room) => {
    socket.leave(room);
  });

  // Now correctly broadcasts userId and username to the issue room
  socket.on('typing', ({ issueId, isTyping }) => {
    socket.to(`issue-${issueId}`).emit('user-typing', {
      userId: socket.userId,
      username: socket.username,
      isTyping
    });
  });

  socket.on('disconnect', () => {
    socketManager.removeBySocketId(socket.id);
  });
});

// ─── Security Middleware ──────────────────────────────────────
app.use(helmet());

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

app.use(express.json());

// ─── Routes ───────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/auth', passwordResetRoutes);
app.use('/api/issues', issueRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/issues/:issueId/comments', commentRoutes);
app.use('/api/users', userRoutes);

// ─── Error handling ───────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Something went wrong!'
  });
});

// ─── Start ────────────────────────────────────────────────────
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});