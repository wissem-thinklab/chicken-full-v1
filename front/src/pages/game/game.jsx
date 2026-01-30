import React, { useEffect, useState } from 'react';
import { useAuthContext } from '../../context/AuthContext';
import { useSocketContext } from '../../context/SocketContext';
import { Redirect, Link } from 'react-router-dom';
import DuplicateSession from '../auth/duplicate-session';

export default function Game({ loaderData }) {
  const { user, isAuthenticated, loading, checkUserBlocked } = useAuthContext();
  const { 
    socket, 
    connected, 
    connectionStatus, 
    users, 
    gameState, 
    chatMessages, 
    error, 
    inUsers,
    clearError,
    joinGame,
    leaveGame,
    sendChatMessage,
    onlineUserCount
  } = useSocketContext();
  
  const [isBlocked, setIsBlocked] = useState(false);
  const [checkingBlocked, setCheckingBlocked] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [showChat, setShowChat] = useState(false);

  // Check if user is blocked on component mount
  useEffect(() => {
    const checkBlockedStatus = async () => {
      try {
        const blocked = await checkUserBlocked();
        setIsBlocked(blocked);
      } catch (error) {
        console.error('Error checking blocked status:', error);
      } finally {
        setCheckingBlocked(false);
      }
    };

    if (isAuthenticated) {
      checkBlockedStatus();
    } else {
      setCheckingBlocked(false);
    }
  }, [isAuthenticated, checkUserBlocked]); // Add checkUserBlocked back since it's now stable

  // Show loading while checking auth or blocked status
  if (loading || checkingBlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 opacity-90"></div>
        <div className="relative z-10">
          <div className="w-16 h-16 border-4 border-game-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-white mt-4 text-center">Loading Game...</p>
        </div>
      </div>
    );
  }

  // Redirect if not authenticated
  if (!isAuthenticated) {
    return <Redirect to="/auth/login" />;
  }

  // Show duplicate session screen if detected
  if (!inUsers || error?.includes('duplicate') || error?.includes('another location')) {
    return <DuplicateSession />;
  }

  // Redirect if user is blocked
  if (isBlocked) {
    return <Redirect to="/auth/blocked" />;
  }

  // Handle chat message submission
  const handleChatSubmit = (e) => {
    e.preventDefault();
    if (chatInput.trim()) {
      sendChatMessage(chatInput);
      setChatInput('');
    }
  };

  // Get connection status color
  const getConnectionColor = () => {
    switch (connectionStatus) {
      case 'connected': return 'bg-green-500';
      case 'connecting': return 'bg-yellow-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="min-h-screen">
      <div className="absolute inset-0 bg-gradient-to-br from-green-900 via-blue-900 to-purple-900 opacity-90"></div>
      
      <div className="relative z-10">
        {/* Game Header */}
        <div className="bg-game-darker/90 backdrop-blur-lg border-b border-game-primary/30 p-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-game-primary/20 rounded-full flex items-center justify-center">
                <img 
                  src={`/avatars/${user?.avatar || '1'}.png`}
                  alt="User Avatar"
                  className="w-10 h-10 rounded-full"
                />
              </div>
              <div>
                <h1 className="text-white font-bold text-xl">Chicken Jock</h1>
                <p className="text-gray-300 text-sm">Welcome, {user?.username || 'Player'}!</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-6">
              {/* Connection Status */}
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${getConnectionColor()} ${connectionStatus === 'connecting' ? 'animate-pulse' : ''}`}></div>
                <span className="text-white text-sm capitalize">{connectionStatus}</span>
              </div>
              
              {/* Online Users */}
              <div className="text-white">
                <span className="text-sm text-gray-400">Online:</span>
                <span className="ml-2 font-bold">{onlineUserCount}</span>
              </div>
              
              {/* Game Test Link */}
              <div className="text-white">
                <Link 
                  to="/game/test" 
                  className="text-sm text-yellow-400 hover:text-yellow-300 transition-colors"
                >
                  🧪 Test Game
                </Link>
              </div>
              
              {/* Game Stats */}
              <div className="text-white">
                <span className="text-sm text-gray-400">Score:</span>
                <span className="ml-2 font-bold">0</span>
              </div>
              <div className="text-white">
                <span className="text-sm text-gray-400">Level:</span>
                <span className="ml-2 font-bold">1</span>
              </div>
            </div>
          </div>
        </div>

        {/* Game Main Area */}
        <div className="max-w-7xl mx-auto p-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Game Area - 3 columns */}
            <div className="lg:col-span-3">
              <div className="bg-game-darker/90 backdrop-blur-lg rounded-2xl border border-game-primary/30 p-8">
                <div className="text-center">
                  <h2 className="text-3xl font-bold text-white mb-4">Game Arena</h2>
                  <p className="text-gray-300 mb-8">
                    {connected ? 'Connected to game server' : 'Connecting to game server...'}
                  </p>
                  
                  {/* Game Canvas Placeholder */}
                  <div className="bg-game-dark/50 rounded-lg p-12 border-2 border-dashed border-game-primary/30">
                    <div className="text-center">
                      <svg className="w-24 h-24 text-game-primary mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" />
                      </svg>
                      <p className="text-white text-lg mb-2">Game Engine Ready</p>
                      <p className="text-gray-400">Phaser game will be initialized here</p>
                      
                      {/* Game State Info */}
                      {gameState && (
                        <div className="mt-4 p-4 bg-game-dark/30 rounded-lg">
                          <p className="text-white">Game Status: {gameState.status}</p>
                          <p className="text-white">Players: {gameState.players?.length || 0}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Game Controls */}
                  <div className="mt-8 flex justify-center space-x-4">
                    <button 
                      onClick={joinGame}
                      disabled={!connected}
                      className="px-6 py-3 bg-game-primary text-white rounded-lg hover:bg-game-secondary transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Join Game
                    </button>
                    <button 
                      onClick={leaveGame}
                      disabled={!connected}
                      className="px-6 py-3 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Leave Game
                    </button>
                    <button 
                      onClick={() => setShowChat(!showChat)}
                      className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors duration-200"
                    >
                      {showChat ? 'Hide' : 'Show'} Chat
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar - 1 column */}
            <div className="space-y-6">
              {/* Online Users */}
              <div className="bg-game-darker/90 backdrop-blur-lg rounded-2xl border border-game-primary/30 p-6">
                <h3 className="text-white font-bold text-lg mb-4">Online Users ({onlineUserCount})</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {users.length === 0 ? (
                    <p className="text-gray-400 text-sm">No users online</p>
                  ) : (
                    users.map((onlineUser) => (
                      <div key={onlineUser.id} className="flex items-center space-x-2">
                        <img 
                          src={`/avatars/${onlineUser.avatar || '1'}.png`}
                          alt={onlineUser.username}
                          className="w-8 h-8 rounded-full"
                        />
                        <span className="text-white text-sm">{onlineUser.username}</span>
                        {onlineUser.id === user?.id && (
                          <span className="text-xs text-game-accent">(You)</span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Chat */}
              {showChat && (
                <div className="bg-game-darker/90 backdrop-blur-lg rounded-2xl border border-game-primary/30 p-6">
                  <h3 className="text-white font-bold text-lg mb-4">Chat</h3>
                  
                  {/* Chat Messages */}
                  <div className="space-y-2 max-h-64 overflow-y-auto mb-4">
                    {chatMessages.length === 0 ? (
                      <p className="text-gray-400 text-sm">No messages yet</p>
                    ) : (
                      chatMessages.map((msg, index) => (
                        <div key={index} className="text-sm">
                          <span className="text-game-accent font-semibold">{msg.username}:</span>
                          <span className="text-gray-300 ml-2">{msg.message}</span>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Chat Input */}
                  <form onSubmit={handleChatSubmit} className="flex space-x-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1 px-3 py-2 bg-game-dark/50 border border-game-primary/30 rounded-lg text-white placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-game-primary"
                    />
                    <button
                      type="submit"
                      disabled={!connected || !chatInput.trim()}
                      className="px-4 py-2 bg-game-primary text-white rounded-lg hover:bg-game-secondary transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                    >
                      Send
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
