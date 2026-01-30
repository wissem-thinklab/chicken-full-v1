import React from 'react';
import { Link } from 'react-router-dom';

export default function Blocked() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gradient-to-br from-red-900 via-orange-900 to-yellow-900 opacity-90"></div>
      
      <div className="relative z-10 w-full max-w-md">
        <div className="bg-game-darker/90 backdrop-blur-lg rounded-2xl border border-red-500/30 shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-red-600 to-orange-600 p-6 text-center">
            <div className="w-20 h-20 mx-auto mb-4 bg-white/20 rounded-full flex items-center justify-center animate-pulse-glow">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Account Blocked</h1>
            <p className="text-orange-200">Your account has been temporarily suspended</p>
          </div>

          <div className="p-8 space-y-6">
            <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <svg className="w-6 h-6 text-red-400 mt-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <div>
                  <h3 className="text-white font-semibold mb-2">Reason for Suspension</h3>
                  <p className="text-gray-300 text-sm">
                    Your account has been blocked due to violation of our community guidelines. 
                    This may include inappropriate behavior, cheating, or other prohibited activities.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-yellow-500/20 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h4 className="text-white font-medium">Suspension Duration</h4>
                  <p className="text-gray-400 text-sm">Temporary suspension - 7 days remaining</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h4 className="text-white font-medium">What happens next?</h4>
                  <p className="text-gray-400 text-sm">You can appeal this decision or wait for the suspension to end</p>
                </div>
              </div>
            </div>

            <div className="bg-game-dark/30 rounded-lg p-4">
              <h4 className="text-white font-medium mb-2">Need Help?</h4>
              <p className="text-gray-300 text-sm mb-3">
                If you believe this is a mistake, please contact our support team.
              </p>
              <div className="space-y-2">
                <a href="mailto:support@chickenjock.com" className="flex items-center space-x-2 text-game-accent hover:text-game-primary transition-colors duration-200">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <span className="text-sm">support@chickenjock.com</span>
                </a>
                <a href="#" className="flex items-center space-x-2 text-game-accent hover:text-game-primary transition-colors duration-200">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-sm">Appeal Decision</span>
                </a>
              </div>
            </div>

            <div className="flex space-x-3">
              <Link
                to="/auth/login"
                className="flex-1 py-2 px-4 bg-gray-700 text-white text-center font-medium rounded-lg hover:bg-gray-600 transition-colors duration-200"
              >
                Back to Login
              </Link>
              <button className="flex-1 py-2 px-4 bg-gradient-to-r from-red-600 to-orange-600 text-white font-medium rounded-lg hover:shadow-lg transform hover:-translate-y-1 transition-all duration-200">
                Contact Support
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}