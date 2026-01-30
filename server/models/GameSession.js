const mongoose = require('mongoose');

/**
 * Game Session Schema for crash-style game
 * Tracks individual player sessions with lane progression
 */
const gameSessionSchema = new mongoose.Schema({
  // User reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  // Game configuration
  betAmount: {
    type: Number,
    required: true,
    min: 0.01,
    max: 10000
  },
  level: {
    type: String,
    required: true,
    enum: ['easy', 'medium', 'hard'],
    default: 'easy'
  },

  // Generated game values
  crashPoint: {
    type: Number,
    required: true,
    min: 1.01
  },

  // Current game state
  currentLane: {
    type: Number,
    required: true,
    min: 1,
    max: 20,
    default: 1
  },
  currentMultiplier: {
    type: Number,
    required: true,
    min: 1,
    default: 1
  },

  // Game status
  status: {
    type: String,
    required: true,
    enum: ['active', 'cashed_out', 'crashed', 'jackpot'],
    default: 'active'
  },

  // Results
  winningAmount: {
    type: Number,
    default: 0
  },
  isJackpot: {
    type: Boolean,
    default: false
  },

  // Timestamps
  startedAt: {
    type: Date,
    default: Date.now
  },
  endedAt: {
    type: Date
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
gameSessionSchema.index({ userId: 1, createdAt: -1 });
gameSessionSchema.index({ status: 1 });
gameSessionSchema.index({ level: 1 });

// Virtual for game duration
gameSessionSchema.virtual('duration').get(function() {
  const end = this.endedAt || new Date();
  return end - this.startedAt;
});

// Virtual for current lane multiplier based on level
gameSessionSchema.virtual('laneMultiplier').get(function() {
  const { min, max } = this.getLevelConfig();
  const laneProgress = (this.currentLane - 1) / 19; // 0 to 1 progression
  return min + (max - min) * laneProgress;
});

// Method to get level configuration
gameSessionSchema.methods.getLevelConfig = function() {
  const configs = {
    easy: { min: 1.01, max: 40, name: 'Easy' },
    medium: { min: 1.5, max: 230, name: 'Medium' },
    hard: { min: 2, max: 500, name: 'Hard' }
  };
  return configs[this.level] || configs.easy;
};

// Method to check if player crashes at current lane
gameSessionSchema.methods.isCrashed = function() {
  return this.currentMultiplier >= this.crashPoint;
};

// Method to calculate winnings
gameSessionSchema.methods.calculateWinnings = function() {
  if (this.status === 'cashed_out' || this.status === 'jackpot') {
    return this.betAmount * this.currentMultiplier;
  }
  return 0;
};

// Method to end game
gameSessionSchema.methods.endGame = function(reason) {
  this.status = reason;
  this.endedAt = new Date();
  this.winningAmount = this.calculateWinnings();
  
  if (reason === 'jackpot') {
    this.isJackpot = true;
    this.currentLane = 20;
    this.currentMultiplier = this.getLevelConfig().max;
  }
  
  return this.save();
};

// Static method to get active session for user
gameSessionSchema.statics.getActiveSession = function(userId) {
  return this.findOne({ 
    userId, 
    status: 'active' 
  }).sort({ startedAt: -1 });
};

// Static method to get user game history
gameSessionSchema.statics.getUserHistory = function(userId, limit = 10) {
  return this.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('userId', 'username avatar');
};

module.exports = mongoose.model('GameSession', gameSessionSchema);
