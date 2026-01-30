const express = require('express');
const router = express.Router();
const AdminService = require('../services/AdminService');
const { generateToken } = require('../middleware/auth');
const Admin = require('../models/Admin');

/**
 * Admin Authentication Routes
 * Handles admin login, registration, and management
 */

// POST /api/admin-auth/login
// Admin login using CIN and password
router.post('/login', async (req, res) => {
  try {
    const { cin, password } = req.body;

    if (!cin || !password) {
      return res.status(400).json({
        success: false,
        message: 'CIN and password are required'
      });
    }

    const result = await AdminService.authenticateAdmin(cin, password);

    if (result.success) {
      // Generate JWT token
      const token = generateToken(result.admin.id);

      res.json({
        success: true,
        message: 'Admin login successful',
        data: {
          admin: result.admin,
          token
        }
      });
    } else {
      res.status(401).json(result);
    }
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/admin-auth/create
// Create new admin account (requires admin authentication)
router.post('/create', async (req, res) => {
  try {
    const { authenticate } = require('../middleware/auth');
    
    // Apply authentication middleware inline
    authenticate(req, res, async () => {
      const {
        cin,
        username,
        firstName,
        lastName,
        email,
        phoneNumber,
        password,
        role = 'admin',
        permissions = ['users', 'games', 'statistics']
      } = req.body;

      // Validation
      const requiredFields = ['cin', 'username', 'firstName', 'lastName', 'email', 'phoneNumber', 'password'];
      const missingFields = requiredFields.filter(field => !req.body[field]);
      
      if (missingFields.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Missing required fields: ${missingFields.join(', ')}`
        });
      }

      const result = await AdminService.createAdmin({
        cin: cin.toUpperCase(),
        username,
        firstName,
        lastName,
        email,
        phoneNumber,
        password,
        role,
        permissions
      }, req.user._id);

      if (result.success) {
        res.status(201).json(result);
      } else {
        res.status(400).json(result);
      }
    });
  } catch (error) {
    console.error('Create admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/admin-auth/all
// Get all admin accounts (requires admin authentication)
router.get('/all', async (req, res) => {
  try {
    const { authenticate } = require('../middleware/auth');
    
    authenticate(req, res, async () => {
      const result = await AdminService.getAllAdmins(req.user._id);

      if (result.success) {
        res.json(result);
      } else {
        res.status(403).json(result);
      }
    });
  } catch (error) {
    console.error('Get admins error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// PUT /api/admin-auth/update/:adminId
// Update admin account (requires admin authentication)
router.put('/update/:adminId', async (req, res) => {
  try {
    const { authenticate } = require('../middleware/auth');
    
    authenticate(req, res, async () => {
      const { adminId } = req.params;
      const updateData = req.body;

      const result = await AdminService.updateAdmin(adminId, updateData, req.user._id);

      if (result.success) {
        res.json(result);
      } else {
        res.status(400).json(result);
      }
    });
  } catch (error) {
    console.error('Update admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// DELETE /api/admin-auth/delete/:adminId
// Delete admin account (requires admin authentication)
router.delete('/delete/:adminId', async (req, res) => {
  try {
    const { authenticate } = require('../middleware/auth');
    
    authenticate(req, res, async () => {
      const { adminId } = req.params;

      const result = await AdminService.deleteAdmin(adminId, req.user._id);

      if (result.success) {
        res.json(result);
      } else {
        res.status(400).json(result);
      }
    });
  } catch (error) {
    console.error('Delete admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/admin-auth/change-password
// Change admin password (requires admin authentication)
router.post('/change-password', async (req, res) => {
  try {
    const { authenticate } = require('../middleware/auth');
    
    authenticate(req, res, async () => {
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password and new password are required'
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 6 characters'
        });
      }

      const result = await AdminService.changePassword(req.user._id, currentPassword, newPassword);

      if (result.success) {
        res.json(result);
      } else {
        res.status(400).json(result);
      }
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/admin-auth/me
// Get current admin profile (requires admin authentication)
router.get('/me', async (req, res) => {
  try {
    const { authenticate } = require('../middleware/auth');
    
    authenticate(req, res, async () => {
      const admin = await Admin.findById(req.user._id).select('-password');
      
      if (!admin) {
        return res.status(404).json({
          success: false,
          message: 'Admin not found'
        });
      }

      res.json({
        success: true,
        data: admin
      });
    });
  } catch (error) {
    console.error('Get admin profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;
