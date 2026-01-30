# 🐔 Chicken Jock Project

A multi-part application with React frontend, Node.js server, and React admin dashboard.

## 🚀 Quick Start

### Prerequisites
- Node.js >= 14.0.0
- npm >= 6.0.0
- MongoDB

### One-Command Development Server

```bash
# Install all dependencies for all services
npm run install-all

# Start all services together
npm start
```

That's it! This will start:
- 🖥️ **Server** on `http://localhost:3660`
- 🎮 **Frontend** on `http://localhost:3661` 
- 🛡️ **Admin Panel** on `http://localhost:3662`

### Individual Service Commands

```bash
# Start only the backend server
npm run server

# Start only the frontend
npm run frontend

# Start only the admin panel
npm run admin
```

## 🎮 Access Information

### Default Admin Login
- **URL:** `http://localhost:3662`
- **CIN:** `ADMIN001`
- **Password:** `chickenjock123!`

### Service URLs
- **Frontend:** `http://localhost:3661`
- **Admin Panel:** `http://localhost:3662`
- **API Server:** `http://localhost:3660`

## 🛠️ Development Commands

### Interactive Controls
When running `npm start`, you can use these keyboard commands:

- `q` - Quit all services
- `r <service>` - Restart specific service (server/frontend/admin)
- `s` - Show service status
- `h` - Show help
- `Ctrl+C` - Force quit all services

### Other Commands
```bash
# Install all dependencies
npm run install-all

# Clean all node_modules
npm run clean

# Show help
npm run help
```

## 📁 Project Structure

```
chicken-jock/
├── front/          # React app with Phaser game engine
├── server/         # Node.js server with Socket.io
├── admin/          # React admin dashboard
└── README.md       # This file
```

## Setup Instructions

### Frontend (React + Phaser)
```bash
cd front
npm start
```
- URL: http://localhost:3000
- Includes: React, Phaser, Axios, Socket.io-client

### Server (Node.js + Socket.io)
```bash
cd server
npm start
```
- URL: http://localhost:3001
- Includes: Express, Socket.io, CORS, Axios

### Admin Dashboard (React)
```bash
cd admin
npm start
```
- URL: http://localhost:3002
- Includes: React, Axios, Socket.io-client

## Dependencies

### Frontend
- react
- react-dom
- phaser
- axios
- socket.io-client

### Server
- express
- socket.io
- cors
- axios

### Admin
- react
- react-dom
- axios
- socket.io-client

## Development

All projects are configured to use JavaScript (no TypeScript). Each folder contains its own package.json with the required dependencies.
