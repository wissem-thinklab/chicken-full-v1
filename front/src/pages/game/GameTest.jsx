import React, { useState, useEffect } from 'react';
import { useAuthContext } from '../../context/AuthContext';
import { useSocketContext } from '../../context/SocketContext';

const GameTest = () => {
  const { user } = useAuthContext();
  const { socket, connected } = useSocketContext();
  
  const [gameState, setGameState] = useState(null);
  const [betAmount, setBetAmount] = useState(10);
  const [level, setLevel] = useState('easy');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  console.log("This is the game test page")

  // Add log message
  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { timestamp, message, type }]);
  };

  // Get current game state
  const getGameState = () => {
    if (socket && connected) {
      socket.emit('game:get_state');
      addLog('Requested game state', 'info');
    }
  };

  // Start new game
  const startGame = () => {
    if (!socket || !connected) {
      addLog('Socket not connected', 'error');
      return;
    }

    setLoading(true);
    socket.emit('game:start', { betAmount, level });
    addLog(`Starting game: ${betAmount} TND, ${level} level`, 'success');
  };

  // Go to next lane
  const goNextLane = () => {
    if (!socket || !connected) {
      addLog('Socket not connected', 'error');
      return;
    }

    setLoading(true);
    socket.emit('game:go');
    addLog('Moving to next lane', 'info');
  };

  // Cash out
  const cashOut = () => {
    if (!socket || !connected) {
      addLog('Socket not connected', 'error');
      return;
    }

    setLoading(true);
    socket.emit('game:cashout');
    addLog('Cashing out', 'warning');
  };

  // Get game history
  const getHistory = () => {
    if (socket && connected) {
      socket.emit('game:history', { limit: 5 });
      addLog('Requested game history', 'info');
    }
  };

  // Get game stats (admin only)
  const getStats = () => {
    if (socket && connected) {
      socket.emit('game:stats');
      addLog('Requested game stats', 'info');
    }
  };

  // Clear logs
  const clearLogs = () => {
    setLogs([]);
  };

  // Setup socket listeners
  useEffect(() => {
    if (!socket) return;

    // Game started
    socket.on('game:started', (data) => {
      setGameState(data);
      setLoading(false);
      addLog(`Game started! Crash point: ${data.crashPoint.toFixed(2)}x`, 'success');
    });

    // Lane update
    socket.on('game:lane_update', (data) => {
      setGameState(prev => ({ ...prev, session: data.session }));
      setLoading(false);
      addLog(data.message, data.action === 'crashed' ? 'error' : 'info');
    });

    // Game result
    socket.on('game:result', (data) => {
      setGameState(prev => ({ ...prev, session: data.session }));
      setLoading(false);
      addLog(data.message, data.action === 'cashed_out' ? 'success' : 'warning');
    });

    // Game state
    socket.on('game:state', (data) => {
      setGameState(data);
      addLog('Game state received', 'info');
    });

    // Game history
    socket.on('game:history', (data) => {
      addLog(`History: ${data.history.length} games loaded`, 'info');
      console.log('Game history:', data);
    });

    // Game stats
    socket.on('game:stats', (data) => {
      addLog(`Stats: ${data.totalGames} games, ${data.activeGames} active`, 'info');
      console.log('Game stats:', data);
    });

    // Jackpot broadcast
    socket.on('game:jackpot', (data) => {
      addLog(`🎉 JACKPOT! ${data.username} won ${data.winnings.toFixed(2)} TND!`, 'success');
    });

    // Error handling
    socket.on('game:error', (data) => {
      setLoading(false);
      addLog(data.message, 'error');
    });

    return () => {
      socket.off('game:started');
      socket.off('game:lane_update');
      socket.off('game:result');
      socket.off('game:state');
      socket.off('game:history');
      socket.off('game:stats');
      socket.off('game:jackpot');
      socket.off('game:error');
    };
  }, [socket]);

  // Auto-get game state on mount
  useEffect(() => {
    if (connected) {
      getGameState();
    }
  }, [connected]);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-6 text-center">🎮 Game Test Panel</h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Game Controls */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Game Controls</h2>
            
            {/* Connection Status */}
            <div className="mb-4">
              <span className={`px-3 py-1 rounded-full text-sm ${
                connected ? 'bg-green-600' : 'bg-red-600'
              }`}>
                {connected ? '🟢 Connected' : '🔴 Disconnected'}
              </span>
              <span className="ml-2 text-sm text-gray-400">
                User: {user?.username}
              </span>
            </div>

            {/* Game Configuration */}
            {!gameState?.hasActiveGame && (
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium mb-2">Bet Amount (TND)</label>
                  <input
                    type="number"
                    value={betAmount}
                    onChange={(e) => setBetAmount(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-gray-700 rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
                    min="1"
                    max="10000"
                    step="0.1"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Level</label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="easy">Easy (1.01-40x)</option>
                    <option value="medium">Medium (1.5-230x)</option>
                    <option value="hard">Hard (2-500x)</option>
                  </select>
                </div>
              </div>
            )}

            {/* Game Actions */}
            <div className="space-y-3">
              {!gameState?.hasActiveGame ? (
                <button
                  onClick={startGame}
                  disabled={loading || !connected}
                  className="w-full py-2 px-4 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 rounded font-medium transition-colors"
                >
                  {loading ? 'Starting...' : '🎮 Start Game'}
                </button>
              ) : (
                <>
                  <button
                    onClick={goNextLane}
                    disabled={loading || !connected || gameState.session?.currentLane >= 20}
                    className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 rounded font-medium transition-colors"
                  >
                    {loading ? 'Moving...' : `➡️ Go to Lane ${gameState.session?.currentLane + 1 || 2}`}
                  </button>
                  
                  <button
                    onClick={cashOut}
                    disabled={loading || !connected || gameState.session?.currentLane <= 1}
                    className="w-full py-2 px-4 bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-600 rounded font-medium transition-colors"
                  >
                    {loading ? 'Cashing out...' : '💰 Cash Out'}
                  </button>
                </>
              )}
              
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={getGameState}
                  disabled={!connected}
                  className="py-2 px-4 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-800 rounded font-medium transition-colors"
                >
                  🔄 Get State
                </button>
                
                <button
                  onClick={getHistory}
                  disabled={!connected}
                  className="py-2 px-4 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-800 rounded font-medium transition-colors"
                >
                  📜 History
                </button>
              </div>
              
              {user?.role === 'admin' && (
                <button
                  onClick={getStats}
                  disabled={!connected}
                  className="w-full py-2 px-4 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 rounded font-medium transition-colors"
                >
                  📊 Admin Stats
                </button>
              )}
            </div>
          </div>

          {/* Game Status */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Game Status</h2>
            
            {gameState?.hasActiveGame ? (
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-400">Status:</span>
                  <span className="font-medium capitalize">{gameState.session?.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Current Lane:</span>
                  <span className="font-medium">{gameState.session?.currentLane}/20</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Current Multiplier:</span>
                  <span className="font-medium text-green-400">
                    {gameState.session?.currentMultiplier?.toFixed(2)}x
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Bet Amount:</span>
                  <span className="font-medium">{gameState.session?.betAmount} TND</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Level:</span>
                  <span className="font-medium capitalize">{gameState.session?.level}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Potential Win:</span>
                  <span className="font-medium text-yellow-400">
                    {gameState.session?.betAmount * gameState.session?.currentMultiplier?.toFixed(2)} TND
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400">
                <div className="text-4xl mb-2">🎮</div>
                <p>No active game</p>
                <p className="text-sm">Start a new game to begin playing</p>
              </div>
            )}
          </div>
        </div>

        {/* Logs */}
        <div className="mt-6 bg-gray-800 rounded-lg p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Activity Logs</h2>
            <button
              onClick={clearLogs}
              className="px-3 py-1 bg-gray-600 hover:bg-gray-700 rounded text-sm transition-colors"
            >
              Clear Logs
            </button>
          </div>
          
          <div className="bg-gray-900 rounded p-4 h-64 overflow-y-auto font-mono text-sm">
            {logs.length === 0 ? (
              <div className="text-gray-500 text-center">No logs yet...</div>
            ) : (
              logs.map((log, index) => (
                <div
                  key={index}
                  className={`mb-1 ${
                    log.type === 'error' ? 'text-red-400' :
                    log.type === 'success' ? 'text-green-400' :
                    log.type === 'warning' ? 'text-yellow-400' :
                    'text-gray-300'
                  }`}
                >
                  <span className="text-gray-500">[{log.timestamp}]</span> {log.message}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameTest;
