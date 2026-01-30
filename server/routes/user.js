const express = require('express');
const User = require('../models/User');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Get user profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        user: req.user.toSafeObject()
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching profile'
    });
  }
});

// Update user profile
router.put('/profile', authenticate, async (req, res) => {
  try {
    const { username, avatar } = req.body;
    const updates = {};

    // Update username if provided
    if (username) {
      // Check if username is already taken by another user
      const existingUser = await User.findOne({ 
        username, 
        _id: { $ne: req.user._id } 
      });
      
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Username is already taken'
        });
      }
      
      updates.username = username;
    }

    // Update avatar if provided
    if (avatar !== undefined) {
      if (avatar < 1 || avatar > 19) {
        return res.status(400).json({
          success: false,
          message: 'Avatar must be between 1 and 19'
        });
      }
      updates.avatar = avatar;
    }

    // Update user
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: updatedUser.toSafeObject()
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating profile'
    });
  }
});

// Get all users (admin only)
router.get('/all', authenticate, requireAdmin, async (req, res) => {
  try {
    const users = await User.find({})
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: {
        users
      }
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching users'
    });
  }
});

// Block user (admin only)
router.post('/block/:userId', authenticate, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason, duration } = req.body; // duration in hours, optional

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.role === 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Cannot block admin users'
      });
    }

    user.isBlocked = true;
    
    if (duration && duration > 0) {
      user.blockedUntil = new Date(Date.now() + duration * 60 * 60 * 1000);
    }

    await user.save();

    // Emit socket event to notify user
    const io = req.app.get('io');
    if (user.socketId) {
      io.to(user.socketId).emit('account:blocked', {
        message: 'Your account has been blocked by an administrator',
        reason: reason || 'Violation of community guidelines',
        blockedUntil: user.blockedUntil
      });
    }

    res.json({
      success: true,
      message: 'User blocked successfully',
      data: {
        user: user.toSafeObject()
      }
    });
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while blocking user'
    });
  }
});

// Unblock user (admin only)
router.post('/unblock/:userId', authenticate, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    user.isBlocked = false;
    user.blockedUntil = null;
    await user.save();

    // Emit socket event to notify user
    const io = req.app.get('io');
    if (user.socketId) {
      io.to(user.socketId).emit('account:unblocked', {
        message: 'Your account has been unblocked'
      });
    }

    res.json({
      success: true,
      message: 'User unblocked successfully',
      data: {
        user: user.toSafeObject()
      }
    });
  } catch (error) {
    console.error('Unblock user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while unblocking user'
    });
  }
});

// Get online users
router.get('/online', authenticate, async (req, res) => {
  try {
    const onlineUsers = await User.find({ isOnline: true })
      .select('username avatar role isOnline')
      .sort({ username: 1 });

    res.json({
      success: true,
      data: {
        users: onlineUsers
      }
    });
  } catch (error) {
    console.error('Get online users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching online users'
    });
  }
});

// Update game stats
router.post('/game-stats', authenticate, async (req, res) => {
  try {
    const { gamesPlayed, gamesWon, highScore, experience } = req.body;
    
    const updates = {};
    if (gamesPlayed !== undefined) updates['gameStats.gamesPlayed'] = gamesPlayed;
    if (gamesWon !== undefined) updates['gameStats.gamesWon'] = gamesWon;
    if (highScore !== undefined) updates['gameStats.highScore'] = highScore;
    if (experience !== undefined) updates['gameStats.experience'] = experience;

    // Calculate level based on experience (simple formula: 100 XP per level)
    if (experience !== undefined) {
      updates['gameStats.currentLevel'] = Math.floor(experience / 100) + 1;
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Game stats updated successfully',
      data: {
        user: updatedUser.toSafeObject()
      }
    });
  } catch (error) {
    console.error('Update game stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating game stats'
    });
  }
});

module.exports = router;
