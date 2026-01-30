const GameSession = require('../models/GameSession');
const RNGService = require('./RNGService');

/**
 * Game Service - Core game logic and session management
 * Handles all game-related operations and business logic
 */
class GameService {
  constructor() {
    this.rng = RNGService;
  }

  /**
   * Start a new game session
   * @param {string} userId - User ID
   * @param {number} betAmount - Bet amount in TND
   * @param {string} level - Game level (easy, medium, hard)
   * @returns {object} Game session data
   */
  async startGame(userId, betAmount, level = 'easy') {
    try {
      // Validate inputs
      this.validateGameStart(userId, betAmount, level);

      // Check if user has active session
      const existingSession = await GameSession.getActiveSession(userId);
      if (existingSession) {
        throw new Error('User already has an active game session');
      }

      // Generate crash point
      const crashPoint = this.rng.generateCrashPoint(level);

      // Create new game session
      const gameSession = new GameSession({
        userId,
        betAmount,
        level,
        crashPoint,
        currentLane: 1,
        currentMultiplier: this.rng.calculateLaneMultiplier(1, level),
        status: 'active'
      });

      await gameSession.save();

      return {
        success: true,
        session: gameSession.toJSON(),
        crashPoint, // Send to client for game logic
        levelConfig: this.rng.getLevelConfig(level)
      };

    } catch (error) {
      console.error('Game start error:', error);
      return {
        success: false,
        message: error.message
      };
    }
  }

  /**
   * Move to next lane
   * @param {string} userId - User ID
   * @returns {object} Game state update
   */
  async goNextLane(userId) {
    try {
      // Get active session
      const session = await GameSession.getActiveSession(userId);
      if (!session) {
        throw new Error('No active game session found');
      }

      // Check if already at last lane
      if (session.currentLane >= 20) {
        throw new Error('Already at maximum lane');
      }

      // Move to next lane
      session.currentLane += 1;
      session.currentMultiplier = this.rng.calculateLaneMultiplier(session.currentLane, session.level);

      // Check for crash
      if (session.isCrashed()) {
        await session.endGame('crashed');
        return {
          success: true,
          action: 'crashed',
          session: session.toJSON(),
          message: `Crashed at ${session.currentMultiplier.toFixed(2)}x!`
        };
      }

      // Check for jackpot
      if (session.currentLane === 20) {
        await session.endGame('jackpot');
        return {
          success: true,
          action: 'jackpot',
          session: session.toJSON(),
          message: `🎉 JACKPOT! Won ${session.winningAmount.toFixed(2)} TND!`
        };
      }

      await session.save();

      return {
        success: true,
        action: 'moved',
        session: session.toJSON(),
        currentLane: session.currentLane,
        currentMultiplier: session.currentMultiplier
      };

    } catch (error) {
      console.error('Go next lane error:', error);
      return {
        success: false,
        message: error.message
      };
    }
  }

  /**
   * Cash out current winnings
   * @param {string} userId - User ID
   * @returns {object} Cash out result
   */
  async cashOut(userId) {
    try {
      // Get active session
      const session = await GameSession.getActiveSession(userId);
      if (!session) {
        throw new Error('No active game session found');
      }

      // Calculate winnings
      const winnings = session.betAmount * session.currentMultiplier;

      // End game with cashout
      await session.endGame('cashed_out');

      return {
        success: true,
        action: 'cashed_out',
        session: session.toJSON(),
        winnings,
        message: `Cashed out ${winnings.toFixed(2)} TND at ${session.currentMultiplier.toFixed(2)}x!`
      };

    } catch (error) {
      console.error('Cash out error:', error);
      return {
        success: false,
        message: error.message
      };
    }
  }

  /**
   * Get current game state
   * @param {string} userId - User ID
   * @returns {object} Current game state
   */
  async getCurrentGameState(userId) {
    try {
      const session = await GameSession.getActiveSession(userId);
      
      if (!session) {
        return {
          success: true,
          hasActiveGame: false
        };
      }

      return {
        success: true,
        hasActiveGame: true,
        session: session.toJSON(),
        currentLane: session.currentLane,
        currentMultiplier: session.currentMultiplier,
        canGo: session.currentLane < 20 && !session.isCrashed(),
        canCashOut: session.currentLane > 1
      };

    } catch (error) {
      console.error('Get game state error:', error);
      return {
        success: false,
        message: error.message
      };
    }
  }

  /**
   * Get user game history
   * @param {string} userId - User ID
   * @param {number} limit - Number of games to retrieve
   * @returns {object} Game history
   */
  async getUserHistory(userId, limit = 10) {
    try {
      const history = await GameSession.getUserHistory(userId, limit);
      
      // Calculate statistics
      const stats = this.calculateUserStats(history);

      return {
        success: true,
        history,
        stats
      };

    } catch (error) {
      console.error('Get user history error:', error);
      return {
        success: false,
        message: error.message
      };
    }
  }

  /**
   * Validate game start parameters
   * @param {string} userId - User ID
   * @param {number} betAmount - Bet amount
   * @param {string} level - Game level
   */
  validateGameStart(userId, betAmount, level) {
    if (!userId) throw new Error('User ID is required');
    if (!betAmount || betAmount <= 0) throw new Error('Invalid bet amount');
    if (betAmount > 10000) throw new Error('Bet amount exceeds maximum limit');
    if (!level || !['easy', 'medium', 'hard'].includes(level)) {
      throw new Error('Invalid game level');
    }
  }

  /**
   * Calculate user statistics
   * @param {array} history - User game history
   * @returns {object} User statistics
   */
  calculateUserStats(history) {
    if (!history || history.length === 0) {
      return {
        totalGames: 0,
        totalWinnings: 0,
        totalBets: 0,
        netProfit: 0,
        winRate: 0,
        biggestWin: 0,
        jackpots: 0
      };
    }

    const totalGames = history.length;
    const totalWinnings = history.reduce((sum, game) => sum + (game.winningAmount || 0), 0);
    const totalBets = history.reduce((sum, game) => sum + (game.betAmount || 0), 0);
    const netProfit = totalWinnings - totalBets;
    const wins = history.filter(game => game.status === 'cashed_out' || game.status === 'jackpot').length;
    const winRate = (wins / totalGames) * 100;
    const biggestWin = Math.max(...history.map(game => game.winningAmount || 0));
    const jackpots = history.filter(game => game.status === 'jackpot').length;

    return {
      totalGames,
      totalWinnings,
      totalBets,
      netProfit,
      winRate,
      biggestWin,
      jackpots
    };
  }

  /**
   * Get game statistics for admin
   * @returns {object} Game statistics
   */
  async getGameStats() {
    try {
      const totalGames = await GameSession.countDocuments();
      const activeGames = await GameSession.countDocuments({ status: 'active' });
      const totalWinnings = await GameSession.aggregate([
        { $group: { _id: null, total: { $sum: '$winningAmount' } } }
      ]);
      const totalBets = await GameSession.aggregate([
        { $group: { _id: null, total: { $sum: '$betAmount' } } }
      ]);

      return {
        success: true,
        stats: {
          totalGames,
          activeGames,
          totalWinnings: totalWinnings[0]?.total || 0,
          totalBets: totalBets[0]?.total || 0,
          houseProfit: (totalBets[0]?.total || 0) - (totalWinnings[0]?.total || 0)
        }
      };

    } catch (error) {
      console.error('Get game stats error:', error);
      return {
        success: false,
        message: error.message
      };
    }
  }
}

module.exports = new GameService();
