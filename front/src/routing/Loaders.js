// Import config for consistent key usage
import { CONFIG } from '../config';

// Auth loaders
export const authLoader = () => {
  // Check if user is authenticated
  const token = localStorage.getItem(CONFIG.AUTH.TOKEN_KEY);
  const user = localStorage.getItem(CONFIG.AUTH.USER_KEY);
  
  if (!token || !user || user === 'undefined') {
    // Redirect to login if not authenticated
    return { redirect: '/auth/login' };
  }
  
  try {
    const userData = JSON.parse(user);
    return { user: userData, token };
  } catch (error) {
    console.error('Error parsing user data:', error);
    return { redirect: '/auth/login' };
  }
};

// Guest loader (for login/register pages)
export const guestLoader = () => {
  const token = localStorage.getItem(CONFIG.AUTH.TOKEN_KEY);
  const user = localStorage.getItem(CONFIG.AUTH.USER_KEY);
  
  if (token && user && user !== 'undefined') {
    try {
      const userData = JSON.parse(user);
      // If user is valid, redirect to game
      return { redirect: '/game' };
    } catch (error) {
      console.error('Error parsing user data:', error);
      // If parsing fails, continue to login/register
      return null;
    }
  }
  
  return null;
};

// Game loader - main protected route
export const gameLoader = () => {
  const token = localStorage.getItem(CONFIG.AUTH.TOKEN_KEY);
  const userData = localStorage.getItem(CONFIG.AUTH.USER_KEY);
  const avatar = localStorage.getItem(CONFIG.AUTH.AVATAR_KEY);
  
  if (!token || !userData || userData === 'undefined') {
    return { redirect: '/auth/login' };
  }
  
  try {
    const user = userData ? JSON.parse(userData) : null;
    return { 
      user: user || { authenticated: true },
      token,
      avatar: avatar || null
    };
  } catch (error) {
    console.error('Error parsing user data:', error);
    return { redirect: '/auth/login' };
  }
};

// Admin loader
export const adminLoader = () => {
  const token = localStorage.getItem(CONFIG.AUTH.TOKEN_KEY);
  const userData = localStorage.getItem(CONFIG.AUTH.USER_KEY);
  
  if (!token || !userData || userData === 'undefined') {
    return { redirect: '/auth/login' };
  }
  
  try {
    const user = userData ? JSON.parse(userData) : null;
    if (!user || user.role !== 'admin') {
      return { redirect: '/game' };
    }
    return { user, token };
  } catch (error) {
    console.error('Error parsing user data:', error);
    return { redirect: '/auth/login' };
  }
};

// Blocked user loader
export const blockedLoader = () => {
  const token = localStorage.getItem(CONFIG.AUTH.TOKEN_KEY);
  const userData = localStorage.getItem(CONFIG.AUTH.USER_KEY);
  
  if (!token || !userData) {
    return { redirect: '/auth/login' };
  }
  
  try {
    const user = userData ? JSON.parse(userData) : null;
    return { user, token };
  } catch (error) {
    console.error('Error parsing user data:', error);
    return { redirect: '/auth/login' };
  }
};

// Error loader
export const errorLoader = () => {
  return { error: 'Page not found' };
};
