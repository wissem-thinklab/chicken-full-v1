const User = require('../models/User');
const { registerHandlers } = require('./gameHandlers');
const gameHandlers = require('./gameHandlers');

// Handle socket connection
const handleConnection = async (socket, io, socketUsers) => {
  const user = socket.user;
  
  console.log(`🔌 User connected: ${user.username} (${socket.id})`);

  // Add user to SocketUsers service
  socketUsers.addUser(socket.id, user.username, user._id.toString());

  // Join user to their personal room
  socket.join(`user_${user._id}`);

  // Get current users from service
  const connectedUsers = socketUsers.getConnectedUsers();

  // Send current online users to the connected user
  socket.emit('users:live', {
    users: connectedUsers,
    count: connectedUsers.length,
    timestamp: new Date()
  });

  // Broadcast to all other users that a new user joined
  socket.broadcast.emit('user:joined', {
    id: user._id,
    username: user.username,
    avatar: user.avatar,
    role: user.role,
    socketId: socket.id,
    connectedAt: new Date()
  });

  // Register game event handlers
  registerHandlers(socket, io);

  // Send initial game state
  await gameHandlers.sendInitialState(socket);

  // Handle joining game
  socket.on('game:join', async (data) => {
    try {
      console.log(`🎮 ${user.username} joined the game`);
      
      // Join game room
      socket.join('game_room');
      
      // Get current game state (simplified for now)
      const gamePlayers = socketUsers.getConnectedUsers().map(u => ({
        id: u.userId,
        username: u.username,
        socketId: u.socketId
      }));

      const gameState = {
        status: 'waiting',
        players: gamePlayers,
        maxPlayers: 4,
        currentPlayers: gamePlayers.length
      };

      // Send game state to the player
      socket.emit('game:state_update', gameState);
      
      // Broadcast to other players in game room
      socket.to('game_room').emit('game:player_joined', {
        id: user._id,
        username: user.username,
        avatar: user.avatar,
        role: user.role
      });

    } catch (error) {
      console.error('Game join error:', error);
      socket.emit('error', { message: 'Failed to join game' });
    }
  });

  // Handle leaving game
  socket.on('game:leave', async (data) => {
    try {
      console.log(`🎮 ${user.username} left the game`);
      
      // Leave game room
      socket.leave('game_room');
      
      // Broadcast to other players in game room
      socket.to('game_room').emit('game:player_left', user._id);

    } catch (error) {
      console.error('Game leave error:', error);
      socket.emit('error', { message: 'Failed to leave game' });
    }
  });

  // Handle game actions
  socket.on('game:action', async (data) => {
    try {
      console.log(`🎮 ${user.username} performed action:`, data);
      
      // Broadcast game action to other players in game room
      socket.to('game_room').emit('game:action', {
        playerId: user._id,
        username: user.username,
        action: data,
        timestamp: new Date()
      });

    } catch (error) {
      console.error('Game action error:', error);
      socket.emit('error', { message: 'Failed to perform game action' });
    }
  });

  // Handle chat messages
  socket.on('chat:send_message', async (data) => {
    try {
      const { message } = data;
      
      if (!message || message.trim().length === 0) {
        return socket.emit('error', { message: 'Message cannot be empty' });
      }

      if (message.length > 200) {
        return socket.emit('error', { message: 'Message too long (max 200 characters)' });
      }

      const chatMessage = {
        id: Date.now() + Math.random(),
        userId: user._id,
        username: user.username,
        avatar: user.avatar,
        message: message.trim(),
        timestamp: new Date()
      };

      console.log(`💬 ${user.username}: ${message}`);

      // Broadcast message to all connected users
      io.emit('chat:message', chatMessage);

    } catch (error) {
      console.error('Chat message error:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Handle chat history request
  socket.on('chat:get_history', async (data) => {
    try {
      // For now, send empty history. In a real app, you'd fetch from database
      socket.emit('chat:history', []);
    } catch (error) {
      console.error('Chat history error:', error);
      socket.emit('error', { message: 'Failed to load chat history' });
    }
  });

  // Admin: Block user
  socket.on('admin:block_user', async (data) => {
    try {
      if (user.role !== 'admin') {
        return socket.emit('error', { message: 'Admin access required' });
      }

      const { userId, reason } = data;
      
      // Find the user's socket and notify them
      const targetUser = socketUsers.getUserByUserId(userId);
      if (targetUser) {
        io.to(targetUser.socketId).emit('account:blocked', {
          message: 'Your account has been blocked by an administrator',
          reason: reason || 'Violation of community guidelines'
        });
      }

      // Broadcast to all admins
      io.emit('admin:user_blocked', {
        userId: targetUser?.userId,
        username: targetUser?.username,
        blockedBy: user.username,
        reason
      });

      console.log(`🔨 Admin ${user.username} blocked user ${targetUser?.username}`);

    } catch (error) {
      console.error('Admin block user error:', error);
      socket.emit('error', { message: 'Failed to block user' });
    }
  });

  // Admin: Unblock user
  socket.on('admin:unblock_user', async (data) => {
    try {
      if (user.role !== 'admin') {
        return socket.emit('error', { message: 'Admin access required' });
      }

      const { userId } = data;
      
      // Find the user's socket and notify them
      const targetUser = socketUsers.getUserByUserId(userId);
      if (targetUser) {
        io.to(targetUser.socketId).emit('account:unblocked', {
          message: 'Your account has been unblocked'
        });
      }

      // Broadcast to all admins
      io.emit('admin:user_unblocked', {
        userId: targetUser?.userId,
        username: targetUser?.username,
        unblockedBy: user.username
      });

      console.log(`🔓 Admin ${user.username} unblocked user ${targetUser?.username}`);

    } catch (error) {
      console.error('Admin unblock user error:', error);
      socket.emit('error', { message: 'Failed to unblock user' });
    }
  });

  // Handle disconnection
  socket.on('disconnect', async (reason) => {
    try {
      console.log(`🔌 User disconnected: ${user.username} (${socket.id}) - Reason: ${reason}`);

      // Remove user from SocketUsers service
      const removedUser = socketUsers.removeUser(socket.id);

      // Broadcast to all other users that this user left
      socket.broadcast.emit('user:left', {
        id: user._id,
        username: user.username,
        timestamp: new Date()
      });

      // If user was in game, notify other players
      if (socket.rooms.has('game_room')) {
        socket.to('game_room').emit('game:player_left', user._id);
      }

    } catch (error) {
      console.error('Disconnect cleanup error:', error);
    }
  });

  // Handle errors
  socket.on('error', (error) => {
    console.error(`Socket error for ${user.username}:`, error);
  });
};

module.exports = {
  handleConnection
};
