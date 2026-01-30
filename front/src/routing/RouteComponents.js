import React, { lazy } from 'react';

// Lazy loaded components
export const LazyLogin = lazy(() => import('../pages/auth/login'));
export const LazyRegister = lazy(() => import('../pages/auth/register'));
export const LazyBlocked = lazy(() => import('../pages/auth/blocked'));
export const LazyPasswordReset = lazy(() => import('../pages/auth/password-reset'));
export const LazyDuplicateSession = lazy(() => import('../pages/auth/duplicate-session'));
export const LazyGame = lazy(() => import('../pages/game/game'));
export const LazyGameTest = lazy(() => import('../pages/game/GameTest'));

// Error components
export const NotFound = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 opacity-90"></div>
    <div className="relative z-10 text-center">
      <h1 className="text-6xl font-bold text-white mb-4">404</h1>
      <p className="text-xl text-gray-300 mb-8">Page not found</p>
      <a 
        href="/auth/login" 
        className="inline-block px-6 py-3 bg-game-primary text-white rounded-lg hover:bg-game-secondary transition-colors duration-200"
      >
        Go Home
      </a>
    </div>
  </div>
);

export const ServerError = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="absolute inset-0 bg-gradient-to-br from-red-900 via-red-800 to-red-900 opacity-90"></div>
    <div className="relative z-10 text-center">
      <h1 className="text-6xl font-bold text-white mb-4">500</h1>
      <p className="text-xl text-gray-300 mb-8">Server error</p>
      <a 
        href="/auth/login" 
        className="inline-block px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200"
      >
        Go Home
      </a>
    </div>
  </div>
);
