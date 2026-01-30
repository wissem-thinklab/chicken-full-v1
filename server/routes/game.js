const express = require('express');
const router = express.Router();
const GameService = require('../services/GameService');

/**
 * Game Routes - HTTP API endpoints for game operations
 * Provides REST API access to game functionality
 */

// Middleware to check if user is authenticated
const { authenticate } = require('../middleware/auth');

// Get current game state
router.get('/state', authenticate, async (req, res) => {
  try {
    const userId = req.user._id.toString();
    const result = await GameService.getCurrentGameState(userId);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Get game state error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Get game history
router.get('/history', authenticate, async (req, res) => {
  try {
    const userId = req.user._id.toString();
    const limit = parseInt(req.query.limit) || 10;
    const result = await GameService.getUserHistory(userId, limit);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Get game history error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Get game statistics (admin only)
router.get('/stats', authenticate, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const result = await GameService.getGameStats();
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Get game stats error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Get level configurations
router.get('/levels', (req, res) => {
  try {
    const RNGService = require('../services/RNGService');
    const levels = {
      easy: RNGService.getLevelConfig('easy'),
      medium: RNGService.getLevelConfig('medium'),
      hard: RNGService.getLevelConfig('hard')
    };
    
    res.json({
      success: true,
      levels
    });
  } catch (error) {
    console.error('Get levels error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Get RTP information
router.get('/rtp', (req, res) => {
  try {
    const RNGService = require('../services/RNGService');
    
    const rtpInfo = {
      targetRTP: RNGService.RTP_TARGET,
      houseEdge: RNGService.HOUSE_EDGE,
      expectedRTP: {
        easy: RNGService.calculateExpectedRTP('easy'),
        medium: RNGService.calculateExpectedRTP('medium'),
        hard: RNGService.calculateExpectedRTP('hard')
      }
    };
    
    res.json({
      success: true,
      rtp: rtpInfo
    });
  } catch (error) {
    console.error('Get RTP error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Get probability distribution (for testing/analysis)
router.get('/probability/:level', (req, res) => {
  try {
    const { level } = req.params;
    const samples = parseInt(req.query.samples) || 10000;
    
    if (!['easy', 'medium', 'hard'].includes(level)) {
      return res.status(400).json({ success: false, message: 'Invalid level' });
    }

    const RNGService = require('../services/RNGService');
    const distribution = RNGService.getProbabilityDistribution(level, samples);
    
    res.json({
      success: true,
      level,
      samples,
      distribution
    });
  } catch (error) {
    console.error('Get probability error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
