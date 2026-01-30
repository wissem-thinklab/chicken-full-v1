const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');

class AdminService {
  // Initialize default admin if none exists
  static async initializeDefaultAdmin() {
    try {
      const existingAdmin = await Admin.findOne({ role: 'super_admin' });
      
      if (!existingAdmin) {
        const defaultAdmin = {
          cin: 'ADMIN001',
          username: 'admin',
          firstName: 'System',
          lastName: 'Administrator',
          email: 'admin@chickenjock.com',
          phoneNumber: '+212600000000',
          password: await Admin.hashPassword('chickenjock123!'),
          role: 'super_admin',
          permissions: ['users', 'games', 'statistics', 'settings', 'admins']
        };

        const admin = new Admin(defaultAdmin);
        await admin.save();
        
        // Return a safe object manually for the initial admin
        const safeAdmin = {
          id: admin._id.toString(),
          cin: admin.cin,
          username: admin.username,
          firstName: admin.firstName,
          lastName: admin.lastName,
          email: admin.email,
          phoneNumber: admin.phoneNumber,
          role: admin.role,
          permissions: admin.permissions,
          isActive: admin.isActive,
          createdAt: admin.createdAt
        };
        
        console.log('✅ Default super admin account created successfully');
        console.log('📋 Login credentials:');
        console.log('   CIN: ADMIN001');
        console.log('   Password: chickenjock123!');
        
        return { success: true, admin: safeAdmin };
      } else {
        console.log('ℹ️ Super admin account already exists');
        return { success: true, admin: existingAdmin };
      }
    } catch (error) {
      console.error('❌ Error initializing default admin:', error);
      return { success: false, error: error.message };
    }
  }

  // Admin authentication using CIN
  static async authenticateAdmin(cin, password) {
    try {
      const admin = await Admin.findOne({ 
        cin: cin.toUpperCase(), 
        isActive: true
      });

      if (!admin) {
        return { success: false, message: 'Invalid admin credentials' };
      }

      const isPasswordValid = await admin.comparePassword(password);
      
      if (!isPasswordValid) {
        return { success: false, message: 'Invalid admin credentials' };
      }

      // Update last login
      admin.lastLogin = new Date();
      await admin.save();

      return {
        success: true,
        admin: admin.toSafeObject()
      };
    } catch (error) {
      console.error('Admin authentication error:', error);
      return { success: false, message: 'Authentication failed' };
    }
  }

  // Create new admin (only existing admin can create)
  static async createAdmin(adminData, creatorId) {
    try {
      // Verify creator is admin
      const creator = await Admin.findById(creatorId);
      if (!creator) {
        return { success: false, message: 'Only admins can create admin accounts' };
      }

      // Check if creator has permission to create admins
      if (!creator.hasPermission('admins')) {
        return { success: false, message: 'Insufficient permissions to create admin accounts' };
      }

      // Check if CIN already exists
      const existingUser = await Admin.findOne({ cin: adminData.cin });
      if (existingUser) {
        return { success: false, message: 'CIN already exists' };
      }

      // Check if email already exists
      const existingEmail = await Admin.findOne({ email: adminData.email });
      if (existingEmail) {
        return { success: false, message: 'Email already exists' };
      }

      // Check if username already exists
      const existingUsername = await Admin.findOne({ username: adminData.username });
      if (existingUsername) {
        return { success: false, message: 'Username already exists' };
      }

      const newAdmin = new Admin({
        ...adminData,
        cin: adminData.cin.toUpperCase(),
        password: await Admin.hashPassword(adminData.password),
        createdBy: creatorId
      });

      await newAdmin.save();

      return {
        success: true,
        message: 'Admin account created successfully',
        admin: newAdmin.toSafeObject()
      };
    } catch (error) {
      console.error('Create admin error:', error);
      return { success: false, message: 'Failed to create admin account' };
    }
  }

  // Update admin profile
  static async updateAdmin(adminId, updateData, updaterId) {
    try {
      // Verify updater is admin
      const updater = await Admin.findById(updaterId);
      if (!updater) {
        return { success: false, message: 'Access denied' };
      }

      // Don't allow role changes through this method unless super admin
      if (!updater.isSuperAdmin()) {
        delete updateData.role;
        delete updateData.permissions;
      }
      delete updateData.cin; // CIN should not be changeable
      delete updateData.createdBy; // Creator should not be changeable

      const updatedAdmin = await Admin.findByIdAndUpdate(
        adminId,
        updateData,
        { new: true, runValidators: true }
      ).select('-password');

      if (!updatedAdmin) {
        return { success: false, message: 'Admin not found' };
      }

      return {
        success: true,
        message: 'Admin account updated successfully',
        admin: updatedAdmin
      };
    } catch (error) {
      console.error('Update admin error:', error);
      return { success: false, message: 'Failed to update admin account' };
    }
  }

  // Get all admins
  static async getAllAdmins(requesterId) {
    try {
      // Verify requester is admin
      const requester = await Admin.findById(requesterId);
      if (!requester || !requester.hasPermission('admins')) {
        return { success: false, message: 'Access denied' };
      }

      const admins = await Admin.find({})
        .select('-password')
        .populate('createdBy', 'username firstName lastName')
        .sort({ createdAt: -1 });

      return { success: true, admins };
    } catch (error) {
      console.error('Get admins error:', error);
      return { success: false, message: 'Failed to fetch admins' };
    }
  }

  // Delete admin (can't delete self, only super admin can delete other admins)
  static async deleteAdmin(adminId, deleterId) {
    try {
      // Can't delete self
      if (adminId === deleterId) {
        return { success: false, message: 'Cannot delete your own account' };
      }

      // Verify deleter is super admin
      const deleter = await Admin.findById(deleterId);
      if (!deleter || !deleter.isSuperAdmin()) {
        return { success: false, message: 'Only super admins can delete admin accounts' };
      }

      const deletedAdmin = await Admin.findByIdAndDelete(adminId);
      if (!deletedAdmin) {
        return { success: false, message: 'Admin not found' };
      }

      return {
        success: true,
        message: 'Admin account deleted successfully'
      };
    } catch (error) {
      console.error('Delete admin error:', error);
      return { success: false, message: 'Failed to delete admin account' };
    }
  }

  // Change admin password
  static async changePassword(adminId, currentPassword, newPassword) {
    try {
      const admin = await Admin.findById(adminId);
      if (!admin) {
        return { success: false, message: 'Admin not found' };
      }

      // Verify current password
      const isCurrentPasswordValid = await admin.comparePassword(currentPassword);
      if (!isCurrentPasswordValid) {
        return { success: false, message: 'Current password is incorrect' };
      }

      // Hash new password and update
      admin.password = await Admin.hashPassword(newPassword);
      await admin.save();

      return { success: true, message: 'Password changed successfully' };
    } catch (error) {
      console.error('Change password error:', error);
      return { success: false, message: 'Failed to change password' };
    }
  }
}

module.exports = AdminService;
