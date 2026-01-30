const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Admin = require('../models/Admin');

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'chicken_jock_super_secret_key_2024';

// Generate JWT Token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
};

// Helper function to find user by ID (checks both User and Admin collections)
const findUserById = async (userId) => {
  // First try to find in User collection (players)
  let user = await User.findById(userId);
  if (user) {
    return { ...user.toObject(), userType: 'player' };
  }
  
  // Then try to find in Admin collection
  let admin = await Admin.findById(userId);
  if (admin) {
    return { ...admin.toObject(), userType: 'admin' };
  }
  
  return null;
};

// Verify JWT Token
const verifyToken = (token) => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    console.log('🔑 Token verified successfully:', decoded);
    return decoded;
  } catch (error) {
    console.error('❌ Token verification failed:', error.message);
    throw error;
  }
};

// Authentication middleware for HTTP routes
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        success: false, 
        message: 'Access denied. No token provided.' 
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    try {
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.userId);
      
      if (!user) {
        return res.status(401).json({ 
          success: false, 
          message: 'Invalid token. User not found.' 
        });
      }

      if (user.isBlockedUser()) {
        return res.status(403).json({ 
          success: false, 
          message: 'Account is blocked.' 
        });
      }

      if (!user.isActive) {
        return res.status(403).json({ 
          success: false, 
          message: 'Account is deactivated.' 
        });
      }

      req.user = user;
      next();
    } catch (jwtError) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid token.' 
      });
    }
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Server error during authentication.' 
    });
  }
};

// Admin middleware
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ 
      success: false, 
      message: 'Admin access required.' 
    });
  }
  next();
};

// Socket.io authentication middleware
const authenticateSocket = async (socket, next) => {
  try {
    console.log('🔐 Socket authentication attempt:', socket.handshake.auth);
    
    const token = socket.handshake.auth.token;
    
    if (!token) {
      console.log('❌ Socket auth: No token provided');
      return next(new Error('Authentication error: No token provided'));
    }

    try {
      const decoded = verifyToken(token);
      console.log('🔑 Socket auth: Token decoded:', decoded);
      
      const user = await findUserById(decoded.userId);
      
      if (!user) {
        console.log('❌ Socket auth: User not found');
        return next(new Error('Authentication error: User not found'));
      }

      // Check if user is blocked (only applies to players)
      if (user.userType === 'player') {
        if (user.isBlocked) {
          console.log('❌ Socket auth: Account is blocked');
          return next(new Error('Authentication error: Account is blocked'));
        }

        if (!user.isActive) {
          console.log('❌ Socket auth: Account is not active');
          return next(new Error('Authentication error: Account is not active'));
        }
      } else {
        // For admins, check if they are active
        if (!user.isActive) {
          console.log('❌ Socket auth: Admin account is not active');
          return next(new Error('Authentication error: Account is not active'));
        }
      }

      console.log('✅ Socket auth: User authenticated:', user.username, `(${user.userType})`);
      
      // Update user's socket information
      if (user.userType === 'player') {
        await User.findByIdAndUpdate(decoded.userId, {
          socketId: socket.id,
          isOnline: true
        });
      } else {
        await Admin.findByIdAndUpdate(decoded.userId, {
          socketId: socket.id,
          isOnline: true
        });
      }

      socket.user = user;
      next();
    } catch (tokenError) {
      console.log('❌ Socket auth: Invalid token:', tokenError.message);
      return next(new Error('Authentication error: Invalid token'));
    }
  } catch (error) {
    console.log('❌ Socket auth: Authentication error:', error.message);
    return next(new Error('Authentication error: ' + error.message));
  }
};

// Socket cleanup on disconnect
const handleSocketDisconnect = async (socket) => {
  try {
    if (socket.user) {
      if (socket.user.userType === 'player') {
        const user = await User.findById(socket.user._id);
        if (user) {
          user.socketId = null;
          user.isOnline = false;
          await user.save();
        }
      } else {
        const admin = await Admin.findById(socket.user._id);
        if (admin) {
          admin.socketId = null;
          admin.isOnline = false;
          await admin.save();
        }
      }
    }
  } catch (error) {
    console.error('Socket disconnect cleanup error:', error);
  }
};

module.exports = {
  generateToken,
  verifyToken,
  authenticate,
  requireAdmin,
  authenticateSocket,
  handleSocketDisconnect,
  JWT_SECRET
};
