class SocketUsers {
  constructor(io) {
    this.io = io;
    this.connectedUsers = [];
  }

  /**
   * Add a user to the connected users list
   * @param {string} socketId - Socket ID
   * @param {string} username - Username
   * @param {string} userId - User ID
   */
  addUser(socketId, username, userId) {
    // Find existing user with the same userId
    const existingUser = this.connectedUsers.find(
      (user) => user.userId === userId
    );

    // If user with same ID exists, notify them before removing
    if (existingUser) {
      // Send notification to the existing user's socket
      this.io.to(existingUser.socketId).emit("account:duplicate_login", {
        message: "Your account is being used from another location",
        timestamp: new Date()
      });
      console.log(
        `⚠️ Notified duplicate login for user ${username} (${userId})` 
      );
    }

    // Remove the existing user (if any) and add the new one
    this.connectedUsers = this.connectedUsers.filter(
      (user) => user.userId !== userId
    );

    // Add the new user
    this.connectedUsers.push({ 
      userId, 
      username, 
      socketId,
      connectedAt: new Date()
    });
    
    console.log(
      `👤 User connected: ${username} (Total: ${this.connectedUsers.length})` 
    );
    
    this.broadcastUserCount();
    this.broadcastUsersList();
  }

  /**
   * Remove a user from the connected users list
   * @param {string} socketId - Socket ID to remove
   */
  removeUser(socketId) {
    const userIndex = this.connectedUsers.findIndex(
      (user) => user.socketId === socketId
    );

    if (userIndex !== -1) {
      const removedUser = this.connectedUsers[userIndex];
      this.connectedUsers.splice(userIndex, 1);
      
      console.log(
        `👤 User disconnected: ${removedUser.username} (Total: ${this.connectedUsers.length})`
      );
      
      this.broadcastUserCount();
      this.broadcastUsersList();
      
      return removedUser;
    }
    
    return null;
  }

  /**
   * Get all connected users
   * @returns {Array} Array of connected users
   */
  getConnectedUsers() {
    return this.connectedUsers.map(user => ({
      userId: user.userId,
      username: user.username,
      socketId: user.socketId,
      connectedAt: user.connectedAt
    }));
  }

  /**
   * Get user by socket ID
   * @param {string} socketId - Socket ID
   * @returns {Object|null} User object or null
   */
  getUserBySocketId(socketId) {
    return this.connectedUsers.find(user => user.socketId === socketId) || null;
  }

  /**
   * Get user by user ID
   * @param {string} userId - User ID
   * @returns {Object|null} User object or null
   */
  getUserByUserId(userId) {
    return this.connectedUsers.find(user => user.userId === userId) || null;
  }

  /**
   * Check if user is connected
   * @param {string} userId - User ID
   * @returns {boolean} True if user is connected
   */
  isUserConnected(userId) {
    return this.connectedUsers.some(user => user.userId === userId);
  }

  /**
   * Get total count of connected users
   * @returns {number} Number of connected users
   */
  getUserCount() {
    return this.connectedUsers.length;
  }

  /**
   * Broadcast user count to all connected clients
   */
  broadcastUserCount() {
    this.io.emit("users:count", {
      count: this.connectedUsers.length,
      timestamp: new Date()
    });
  }

  /**
   * Broadcast the complete users list to all connected clients
   */
  broadcastUsersList() {
    this.io.emit("users:live", {
      users: this.getConnectedUsers(),
      count: this.connectedUsers.length,
      timestamp: new Date()
    });
  }

  /**
   * Get user statistics
   * @returns {Object} User statistics
   */
  getStats() {
    return {
      totalUsers: this.connectedUsers.length,
      users: this.getConnectedUsers(),
      timestamp: new Date()
    };
  }

  /**
   * Clear all connected users (for server restart/shutdown)
   */
  clearAllUsers() {
    const userCount = this.connectedUsers.length;
    this.connectedUsers = [];
    
    console.log(`🧹 Cleared ${userCount} connected users`);
    this.broadcastUserCount();
    this.broadcastUsersList();
  }

  /**
   * Update user information
   * @param {string} socketId - Socket ID
   * @param {Object} updates - User data to update
   */
  updateUser(socketId, updates) {
    const user = this.getUserBySocketId(socketId);
    if (user) {
      Object.assign(user, updates);
      this.broadcastUsersList();
      return user;
    }
    return null;
  }
}

module.exports = SocketUsers;
