import { createContext, useContext, useEffect, useState, useRef } from "react";
import { CONFIG } from "../config";
import { io } from "socket.io-client";
import { useAuthContext } from "./AuthContext";

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user, isAuthenticated, token, handleLogout } = useAuthContext();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState(null);
  const [users, setUsers] = useState([]);
  const [inUsers, setInUsers] = useState(true);
  const [gameState, setGameState] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('disconnected'); // disconnected, connecting, connected, error
  
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  useEffect(() => {
    // No user or no token = no socket connection
    if (!user || !token || !isAuthenticated) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setConnected(false);
        setConnectionStatus('disconnected');
        setUsers([]);
        setGameState(null);
        setChatMessages([]);
      }
      return;
    }

    // Create socket connection
    console.log('🔌 Creating socket connection to:', CONFIG.SOCKET_URL);
    console.log('🔑 Auth data:', { token: token ? 'present' : 'missing', userId: user?.id, username: user?.username });
    console.log('👤 Full user object:', user);
    
    if (!user?.id) {
      console.error('❌ No user ID found, cannot connect socket');
      return;
    }
    
    const newSocket = io(CONFIG.SOCKET_URL, {
      auth: { 
        token,
        userId: user.id,
        username: user.username,
        avatar: user.avatar
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: maxReconnectAttempts,
      timeout: 10000,
    });

    setConnectionStatus('connecting');

    // Connection events
    newSocket.on("connect", () => {
      console.log("✅ Socket connected:", newSocket.id);
      setConnected(true);
      setConnectionStatus('connected');
      setError(null);
      reconnectAttempts.current = 0;
      setInUsers(true);
    });

    newSocket.on("disconnect", (reason) => {
      console.log("❌ Socket disconnected:", reason);
      setConnected(false);
      setConnectionStatus('disconnected');
      
      // If server initiated disconnect, it might be due to duplicate login
      if (reason === 'io server disconnect') {
        setInUsers(false);
      }
    });

    newSocket.on("connect_error", (err) => {
      console.error("❌ Socket connection error:", err.message);
      console.error("❌ Socket error details:", err);
      setError(`Connection failed: ${err.message}`);
      setConnectionStatus('error');
      
      // Handle specific error cases
      if (err.message === 'Authentication error: Invalid token') {
        console.log("🔐 Authentication failed - token may be expired");
        handleLogout();
      }
    });

    newSocket.on("connect_timeout", () => {
      console.error("🕰️ Socket connection timed out");
      setError("Connection timed out");
      setConnectionStatus('error');
    });

    newSocket.on("reconnect_attempt", () => {
      console.log("🔄 Reconnection attempt:", reconnectAttempts.current);
      reconnectAttempts.current++;
      
      if (reconnectAttempts.current >= maxReconnectAttempts) {
        console.error("🔌 Max reconnection attempts reached");
      }
    });

    // User management events
    newSocket.on("users:live", (data) => {
      console.log("👥 Live users updated:", data.users);
      setUsers(data.users || []);
    });

    newSocket.on("user:joined", (userData) => {
      console.log("👤 User joined:", userData);
      setUsers(prev => {
        const exists = prev.find(u => u.id === userData.id);
        if (!exists) {
          return [...prev, userData];
        }
        return prev;
      });
    });

    newSocket.on("user:left", (userData) => {
      console.log("👤 User left:", userData);
      setUsers(prev => prev.filter(u => u.id !== userData.id));
    });

    // Duplicate login handling
    newSocket.on("account:duplicate_login", (data) => {
      console.warn("⚠️ Duplicate login detected:", data);
      setInUsers(false);
      setError(data?.message || "Your account is being used from another location");
      // Remove auto-logout - let user decide from the duplicate session screen
    });

    // Game events
    newSocket.on("game:state_update", (state) => {
      console.log("🎮 Game state updated:", state);
      setGameState(state);
    });

    newSocket.on("game:player_joined", (playerData) => {
      console.log("🎮 Player joined game:", playerData);
      setGameState(prev => ({
        ...prev,
        players: [...(prev?.players || []), playerData]
      }));
    });

    newSocket.on("game:player_left", (playerId) => {
      console.log("🎮 Player left game:", playerId);
      setGameState(prev => ({
        ...prev,
        players: prev?.players?.filter(p => p.id !== playerId) || []
      }));
    });

    // Chat events
    newSocket.on("chat:message", (message) => {
      console.log("💬 New chat message:", message);
      setChatMessages(prev => [...prev, message]);
    });

    newSocket.on("chat:history", (messages) => {
      console.log("💬 Chat history loaded:", messages);
      setChatMessages(messages || []);
    });

    // System events
    newSocket.on("system:notification", (notification) => {
      console.log("🔔 System notification:", notification);
      // You can integrate with a toast system here
      if (notification.type === 'warning' || notification.type === 'error') {
        setError(notification.message);
      }
    });

    // Admin events (if user is admin)
    if (user.role === 'admin') {
      newSocket.on("admin:user_blocked", (data) => {
        console.log("🔨 User blocked by admin:", data);
        // Update users list if needed
        setUsers(prev => prev.map(u => 
          u.id === data.userId ? { ...u, blocked: true } : u
        ));
      });

      newSocket.on("admin:user_unblocked", (data) => {
        console.log("🔓 User unblocked by admin:", data);
        setUsers(prev => prev.map(u => 
          u.id === data.userId ? { ...u, blocked: false } : u
        ));
      });
    }

    setSocket(newSocket);

    // Cleanup function
    return () => {
      console.log("🔌 Cleaning up socket connection");
      newSocket.disconnect();
      newSocket.off("users:live");
      newSocket.off("user:joined");
      newSocket.off("user:left");
      newSocket.off("account:duplicate_login");
      newSocket.off("game:state_update");
      newSocket.off("game:player_joined");
      newSocket.off("game:player_left");
      newSocket.off("chat:message");
      newSocket.off("chat:history");
      newSocket.off("system:notification");
      
      if (user.role === 'admin') {
        newSocket.off("admin:user_blocked");
        newSocket.off("admin:user_unblocked");
      }
    };
  }, [user?.id, token, isAuthenticated]); // Only depend on user ID, token, and auth status

  // Socket actions
  const joinGame = () => {
    if (socket && connected) {
      socket.emit("game:join");
    }
  };

  const leaveGame = () => {
    if (socket && connected) {
      socket.emit("game:leave");
    }
  };

  const sendChatMessage = (message) => {
    if (socket && connected) {
      socket.emit("chat:send_message", { message });
    }
  };

  const sendGameAction = (action) => {
    if (socket && connected) {
      socket.emit("game:action", action);
    }
  };

  // Admin actions
  const blockUser = (userId, reason) => {
    if (socket && connected && user?.role === 'admin') {
      socket.emit("admin:block_user", { userId, reason });
    }
  };

  const unblockUser = (userId) => {
    if (socket && connected && user?.role === 'admin') {
      socket.emit("admin:unblock_user", { userId });
    }
  };

  // Clear error
  const clearError = () => {
    setError(null);
  };

  // Context value
  const value = {
    // Socket state
    socket,
    connected,
    connectionStatus,
    error,
    inUsers,
    
    // Real-time data
    users,
    gameState,
    chatMessages,
    
    // Actions
    joinGame,
    leaveGame,
    sendChatMessage,
    sendGameAction,
    blockUser,
    unblockUser,
    clearError,
    
    // Computed values
    onlineUserCount: users.length,
    isGameActive: gameState?.status === 'active',
    currentGamePlayers: gameState?.players || [],
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocketContext = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocketContext must be used within SocketProvider");
  }
  return context;
};
