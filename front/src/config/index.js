// Configuration constants
export const CONFIG = {
  // API Configuration
  API_URL: process.env.REACT_APP_API_URL || 'http://localhost:3660',
  SOCKET_URL: process.env.REACT_APP_SOCKET_URL || 'http://localhost:3660',
  
  // Game Configuration
  GAME_CONFIG: {
    MAX_PLAYERS: 4,
    GAME_DURATION: 300, // 5 minutes in seconds
    RESPAWN_TIME: 3, // seconds
  },
  
  // Authentication Configuration
  AUTH: {
    TOKEN_KEY: 'chicken_jock_token',
    USER_KEY: 'chicken_jock_user',
    AVATAR_KEY: 'chicken_jock_avatar',
    TOKEN_EXPIRY: 24 * 60 * 60 * 1000, // 24 hours
  },
  
  // UI Configuration
  UI: {
    LOADING_DELAY: 500, // ms
    TOAST_DURATION: 3000, // ms
    ANIMATION_DURATION: 300, // ms
  }
};
