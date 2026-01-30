import React from 'react';
import { useSocketContext } from '../../context/SocketContext';
import { useAuthContext } from '../../context/AuthContext';

const DuplicateSession = () => {
  const { error, clearError } = useSocketContext();
  const { handleLogout } = useAuthContext();

  const handleForceLogout = () => {
    clearError();
    handleLogout();
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-red-900 via-orange-900 to-yellow-900 opacity-90"></div>
      
      {/* Content */}
      <div className="relative z-10 max-w-md w-full mx-4">
        <div className="bg-black/50 backdrop-blur-lg rounded-2xl p-8 border border-red-500/30 shadow-2xl">
          {/* Warning icon */}
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center border-2 border-red-500">
              <svg 
                className="w-10 h-10 text-red-400" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" 
                />
              </svg>
            </div>
          </div>

          {/* Title */}
          <h1 className="text-3xl font-bold text-white text-center mb-4">
            Duplicate Session Detected
          </h1>

          {/* Message */}
          <div className="text-center mb-8">
            <p className="text-gray-300 mb-4">
              Your account is being used from another location or device.
            </p>
            <p className="text-red-400 font-medium">
              {error || "For your security, you'll be logged out automatically."}
            </p>
          </div>

          {/* Security info */}
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-6">
            <div className="flex items-start space-x-3">
              <svg 
                className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" 
                />
              </svg>
              <div className="text-sm text-gray-300">
                <p className="font-medium text-red-400 mb-1">Security Notice:</p>
                <p>
                  This action helps protect your account from unauthorized access. 
                  If this wasn't you, please change your password immediately.
                </p>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="space-y-3">
            <button
              onClick={handleForceLogout}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 flex items-center justify-center space-x-2"
            >
              <svg 
                className="w-5 h-5" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" 
                />
              </svg>
              <span>Logout Now</span>
            </button>

            <button
              onClick={() => window.location.reload()}
              className="w-full bg-gray-700 hover:bg-gray-600 text-white font-medium py-3 px-4 rounded-lg transition-all duration-200 flex items-center justify-center space-x-2"
            >
              <svg 
                className="w-5 h-5" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" 
                />
              </svg>
              <span>Make this my current session</span>
            </button>
          </div>

          {/* Help text */}
          <div className="mt-6 text-center">
            <p className="text-gray-400 text-sm">
              Need help? Contact support at{' '}
              <a 
                href="mailto:support@chickenjock.com" 
                className="text-blue-400 hover:text-blue-300 underline"
              >
                support@chickenjock.com
              </a>
            </p>
          </div>
        </div>

        {/* Animated warning border effect */}
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-red-600 via-orange-600 to-yellow-600 opacity-20 blur-xl -z-10 animate-pulse"></div>
      </div>
    </div>
  );
};

export default DuplicateSession;
