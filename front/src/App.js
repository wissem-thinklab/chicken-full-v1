import React from 'react';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import AppRoutes from './routing/AppRoutes';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <div className="App">
          <AppRoutes />
        </div>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
