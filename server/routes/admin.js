const express = require('express');
const router = express.Router();
const User = require('../models/User');
const GameSession = require('../models/GameSession');
const { authenticate, requireAdmin } = require('../middleware/auth');

/**
 * Admin Routes - API endpoints for admin panel
 * Provides administrative access to user management, game monitoring, and statistics
 */

// Middleware to check if user is admin
router.use(authenticate);
router.use(requireAdmin);

/**
 * GET /api/admin/users
 * Get all users with pagination and filtering
 */
router.get('/users', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      status = 'all',
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    // Build filter
    const filter = {};
    if (search) {
      filter.$or = [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (status === 'active') {
      filter.isBlocked = false;
    } else if (status === 'blocked') {
      filter.isBlocked = true;
    }

    const users = await User.find(filter)
      .select('-password')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(filter);

    res.json({
      success: true,
      data: users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

/**
 * POST /api/admin/users/:userId/block
 * Block a user
 */
router.post('/users/:userId/block', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Cannot block admin user' });
    }

    user.isBlocked = true;
    user.isActive = false;
    await user.save();

    res.json({
      success: true,
      message: 'User blocked successfully',
      data: { userId, isBlocked: true }
    });
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

/**
 * POST /api/admin/users/:userId/unblock
 * Unblock a user
 */
router.post('/users/:userId/unblock', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.isBlocked = false;
    user.isActive = true;
    await user.save();

    res.json({
      success: true,
      message: 'User unblocked successfully',
      data: { userId, isBlocked: false }
    });
  } catch (error) {
    console.error('Unblock user error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

/**
 * DELETE /api/admin/users/:userId
 * Delete a user
 */
router.delete('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Cannot delete admin user' });
    }

    // Also delete user's game sessions
    await GameSession.deleteMany({ userId });

    await User.findByIdAndDelete(userId);

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

/**
 * GET /api/admin/games
 * Get all game sessions with pagination and filtering
 */
router.get('/games', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      status = 'all',
      level = 'all',
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    // Build filter
    const filter = {};
    if (status !== 'all') {
      filter.status = status;
    }
    if (level !== 'all') {
      filter.level = level;
    }
    if (search) {
      filter.$or = [
        { userId: { $regex: search, $options: 'i' } }
      ];
    }

    const games = await GameSession.find(filter)
      .populate('userId', 'username email')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await GameSession.countDocuments(filter);

    res.json({
      success: true,
      data: games,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get games error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

/**
 * PUT /api/admin/games/:gameId
 * Update a game session
 */
router.put('/games/:gameId', async (req, res) => {
  try {
    const { gameId } = req.params;
    const updates = req.body;

    const game = await GameSession.findByIdAndUpdate(
      gameId,
      updates,
      { new: true, runValidators: true }
    ).populate('userId', 'username email');

    if (!game) {
      return res.status(404).json({ success: false, message: 'Game not found' });
    }

    res.json({
      success: true,
      message: 'Game updated successfully',
      data: game
    });
  } catch (error) {
    console.error('Update game error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

/**
 * DELETE /api/admin/games/:gameId
 * Delete a game session
 */
router.delete('/games/:gameId', async (req, res) => {
  try {
    const { gameId } = req.params;

    const game = await GameSession.findByIdAndDelete(gameId);
    if (!game) {
      return res.status(404).json({ success: false, message: 'Game not found' });
    }

    res.json({
      success: true,
      message: 'Game deleted successfully'
    });
  } catch (error) {
    console.error('Delete game error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

/**
 * GET /api/admin/stats
 * Get comprehensive admin statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const { timeRange = '7d' } = req.query;
    
    // Calculate date range
    const now = new Date();
    let startDate;
    
    switch (timeRange) {
      case '24h':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    // User statistics
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true, isBlocked: false });
    const blockedUsers = await User.countDocuments({ isBlocked: true });
    const adminUsers = await User.countDocuments({ role: 'admin' });
    const newUsers = await User.countDocuments({ createdAt: { $gte: startDate } });

    // Game statistics
    const totalGames = await GameSession.countDocuments();
    const activeGames = await GameSession.countDocuments({ status: 'active' });
    const completedGames = await GameSession.countDocuments({ 
      status: { $in: ['cashed_out', 'crashed', 'jackpot'] },
      createdAt: { $gte: startDate }
    });
    const crashedGames = await GameSession.countDocuments({ 
      status: 'crashed',
      createdAt: { $gte: startDate }
    });
    const cashedOutGames = await GameSession.countDocuments({ 
      status: 'cashed_out',
      createdAt: { $gte: startDate }
    });
    const jackpotGames = await GameSession.countDocuments({ 
      status: 'jackpot',
      createdAt: { $gte: startDate }
    });

    // Financial statistics
    const gamesInPeriod = await GameSession.find({ createdAt: { $gte: startDate } });
    const totalRevenue = gamesInPeriod.reduce((sum, game) => sum + (game.betAmount || 0), 0);
    const totalPayouts = gamesInPeriod.reduce((sum, game) => sum + (game.winnings || 0), 0);
    const houseProfit = totalRevenue - totalPayouts;
    const averageBetSize = gamesInPeriod.length > 0 ? totalRevenue / gamesInPeriod.length : 0;
    const actualRTP = totalRevenue > 0 ? (totalPayouts / totalRevenue) * 100 : 0;

    // Game statistics calculations
    const averageMultiplier = gamesInPeriod.length > 0 
      ? gamesInPeriod.reduce((sum, game) => sum + (game.currentMultiplier || 1), 0) / gamesInPeriod.length 
      : 1;

    // Level distribution
    const levelStats = await GameSession.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: { _id: '$level', count: { $sum: 1 }, totalBet: { $sum: '$betAmount' } } },
      { $project: { level: '$_id', count: 1, averageBet: { $divide: ['$totalBet', '$count'] } } }
    ]);

    const levelDistribution = {};
    levelStats.forEach(stat => {
      levelDistribution[stat.level] = {
        count: stat.count,
        averageBet: stat.averageBet
      };
    });

    // Crash point distribution
    const crashStats = await GameSession.aggregate([
      { $match: { createdAt: { $gte: startDate }, crashPoint: { $exists: true } } },
      {
        $bucket: {
          groupBy: '$crashPoint',
          boundaries: [0, 2, 10, 50, Infinity],
          default: 'other',
          output: { count: { $sum: 1 } }
        }
      }
    ]);

    const crashPointDistribution = {
      under2x: 0,
      x2to10x: 0,
      x10to50x: 0,
      over50x: 0
    };

    crashStats.forEach(bucket => {
      if (bucket._id < 2) crashPointDistribution.under2x = bucket.count;
      else if (bucket._id < 10) crashPointDistribution.x2to10x = bucket.count;
      else if (bucket._id < 50) crashPointDistribution.x10to50x = bucket.count;
      else crashPointDistribution.over50x = bucket.count;
    });

    // Find largest win and bet
    const largestWin = gamesInPeriod.reduce((max, game) => 
      Math.max(max, game.winnings || 0), 0
    );
    const largestBet = gamesInPeriod.reduce((max, game) => 
      Math.max(max, game.betAmount || 0), 0
    );

    // Calculate growth rates (simplified)
    const revenueGrowth = 15.2; // Placeholder - would compare with previous period
    const gamesGrowth = 8.7; // Placeholder
    const userRetentionRate = 67.3; // Placeholder

    res.json({
      success: true,
      data: {
        // User stats
        totalUsers,
        activeUsers,
        blockedUsers,
        adminUsers,
        newUsers,
        userRetentionRate,
        
        // Game stats
        totalGames,
        activeGames,
        completedGames,
        crashedGames,
        cashedOutGames,
        jackpotGames,
        averageMultiplier,
        
        // Financial stats
        totalRevenue,
        totalPayouts,
        houseProfit,
        averageBetSize,
        actualRTP,
        largestWin,
        largestBet,
        revenueGrowth,
        gamesGrowth,
        
        // Distributions
        levelDistribution,
        crashPointDistribution,
        
        // Time range info
        timeRange,
        startDate,
        endDate: now
      }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
