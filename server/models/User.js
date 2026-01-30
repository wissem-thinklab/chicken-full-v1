const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Player identification
  cin: {
    type: String,
    required: [true, 'CIN is required'],
    unique: true,
    trim: true,
    match: [/^[A-Za-z0-9]+$/, 'CIN can only contain letters and numbers']
  },
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters'],
    maxlength: [20, 'Username cannot exceed 20 characters'],
    match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores']
  },
  
  // Personal information
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  phoneNumber: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
    match: [/^[+]?[\d\s\-\(\)]+$/, 'Please enter a valid phone number']
  },
  
  // Authentication
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters']
  },
  avatar: {
    type: Number,
    default: 1,
    min: 1,
    max: 19
  },
  
  // Player specific fields (no role field - all users are players)
  isBlocked: {
    type: Boolean,
    default: false
  },
  blockedUntil: {
    type: Date,
    default: null
  },
  
  // Game statistics
  gamesPlayed: {
    type: Number,
    default: 0
  },
  gamesWon: {
    type: Number,
    default: 0
  },
  totalEarnings: {
    type: Number,
    default: 0
  },
  currentLevel: {
    type: Number,
    default: 1
  },
  experience: {
    type: Number,
    default: 0
  },
  
  // Tracking
  lastLogin: {
    type: Date,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  },
  socketId: {
    type: String,
    default: null
  },
  isOnline: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  // Remove deprecated options, use defaults
});

// Static method to hash password
userSchema.statics.hashPassword = async function(password) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
};

// Instance method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Get user data without sensitive information
userSchema.methods.toSafeObject = function() {
  const userObject = this.toObject();
  delete userObject.password;
  // Convert _id to id for frontend compatibility
  userObject.id = userObject._id.toString();
  return userObject;
};

// Check if user is blocked
userSchema.methods.isBlockedUser = function() {
  if (!this.isBlocked) return false;
  if (!this.blockedUntil) return this.isBlocked;
  
  // If blockedUntil is set and has passed, unblock the user
  if (this.blockedUntil < new Date()) {
    this.isBlocked = false;
    this.blockedUntil = null;
    return this.save().then(() => false);
  }
  
  return true;
};

// Update last login
userSchema.methods.updateLastLogin = function() {
  this.lastLogin = new Date();
  return this.save();
};

// Add virtual for win rate
userSchema.virtual('winRate').get(function() {
  if (this.gameStats.gamesPlayed === 0) return 0;
  return (this.gameStats.gamesWon / this.gameStats.gamesPlayed * 100).toFixed(1);
});

module.exports = mongoose.model('User', userSchema);
