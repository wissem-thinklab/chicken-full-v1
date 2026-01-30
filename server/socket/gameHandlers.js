const GameService = require('../services/GameService');

/**
 * Game Socket Event Handlers
 * Handles real-time game events and communication
 */
class GameSocketHandlers {
  constructor() {
    this.gameService = GameService;
  }

  /**
   * Register game event handlers
   * @param {object} socket - Socket.io socket instance
   * @param {object} io - Socket.io server instance
   */
  registerHandlers(socket, io) {
    const gameService = GameService; // Store reference to maintain context
    const userId = socket.user._id.toString();

    // Start new game
    socket.on('game:start', async (data) => {
      try {
        const { betAmount, level } = data;

        console.log("Game Starting with :", data)
        
        // Validate input
        if (!betAmount || !level) {
          socket.emit('game:error', { message: 'Bet amount and level are required' });
          return;
        }

        // Start game - REAL GAME SERVICE CALL
        const result = await gameService.startGame(userId, betAmount, level);
        
        if (result.success) {
          socket.emit('game:started', {
            session: result.session,
            crashPoint: result.crashPoint,
            levelConfig: result.levelConfig,
            message: 'Game started! Good luck!'
          });
        } else {
          socket.emit('game:error', { message: result.message });
        }

      } catch (error) {
        console.error('Game start socket error:', error);
        socket.emit('game:error', { message: 'Failed to start game' });
      }
    });

    // Go to next lane
    socket.on('game:go', async () => {
      try {
        // Go to next lane - REAL GAME SERVICE CALL
        const result = await gameService.goNextLane(userId);
        
        if (result.success) {
          socket.emit('game:lane_update', {
            action: result.action,
            session: result.session,
            currentLane: result.currentLane,
            currentMultiplier: result.currentMultiplier,
            message: result.message
          });

          // Handle special events
          if (result.action === 'jackpot') {
            // Broadcast jackpot to all users
            io.emit('game:jackpot', {
              username: socket.user.username,
              winnings: result.session.winningAmount,
              level: result.session.level
            });
          }
        } else {
          socket.emit('game:error', { message: result.message });
        }

      } catch (error) {
        console.error('Game go socket error:', error);
        socket.emit('game:error', { message: 'Failed to move to next lane' });
      }
    });

    // Cash out
    socket.on('game:cashout', async () => {
      try {
        // Cash out - REAL GAME SERVICE CALL
        const result = await gameService.cashOut(userId);
        
        if (result.success) {
          socket.emit('game:result', {
            action: result.action,
            session: result.session,
            winnings: result.winnings,
            message: result.message
          });
        } else {
          socket.emit('game:error', { message: result.message });
        }

      } catch (error) {
        console.error('Game cashout socket error:', error);
        socket.emit('game:error', { message: 'Failed to cash out' });
      }
    });

    // Get current game state
    socket.on('game:get_state', async () => {
      try {
        // Get current game state - REAL GAME SERVICE CALL
        const result = await gameService.getCurrentGameState(userId);
        
        socket.emit('game:state', result);
        console.log(`🎮 Game state requested by ${socket.user.username}`);
      } catch (error) {
        console.error('Game get state socket error:', error);
        socket.emit('error', { message: 'Failed to get game state' });
      }
    });

    // Get game history
    socket.on('game:history', async (data) => {
      try {
        const { limit = 10 } = data;
        // Get game history - REAL GAME SERVICE CALL
        const result = await gameService.getUserHistory(userId, limit);
        
        if (result.success) {
          socket.emit('game:history', result);
        } else {
          socket.emit('game:error', { message: result.message });
        }

      } catch (error) {
        console.error('Game history socket error:', error);
        socket.emit('game:error', { message: 'Failed to get game history' });
      }
    });

    // Get game statistics (admin only)
    socket.on('game:stats', async () => {
      try {
        // Check if user is admin
        if (socket.user.role !== 'admin') {
          socket.emit('game:error', { message: 'Access denied' });
          return;
        }
        // Get game statistics - REAL GAME SERVICE CALL
        const result = await gameService.getGameStats();
        
        if (result.success) {
          socket.emit('game:stats', result.stats);
        } else {
          socket.emit('game:error', { message: result.message });
        }

      } catch (error) {
        console.error('Game stats socket error:', error);
        socket.emit('game:error', { message: 'Failed to get game statistics' });
      }
    });

    // Handle disconnection - cleanup active games if needed
    socket.on('disconnect', () => {
      console.log(`Game socket disconnected for user: ${socket.user.username}`);
    });
  }

  /**
   * Send initial game state to user
   * @param {object} socket - Socket.io socket instance
   */
  async sendInitialState(socket) {
    try {
      const userId = socket.user._id.toString();
      // Send initial game state - REAL GAME SERVICE CALL
      const result = await GameService.getCurrentGameState(userId);
      
      socket.emit('game:state', result);
      console.log(`🎮 Sent initial game state to ${socket.user.username}`);
    } catch (error) {
      console.error('Send initial game state error:', error);
      socket.emit('error', { message: 'Failed to load game state' });
    }
  }
}

module.exports = new GameSocketHandlers();
