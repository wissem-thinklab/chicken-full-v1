# Admin API Documentation

This document describes the API endpoints available for the admin panel.

## Base URL
```
http://localhost:5000/api/admin
```

## Authentication
All endpoints require:
- JWT token in `Authorization: Bearer <token>` header
- User must have `admin` role

## Response Format
```json
{
  "success": true|false,
  "message": "Optional message",
  "data": {...}
}
```

---

## Users Management

### GET /users
Get all users with pagination and filtering.

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 10)
- `search` (string): Search by username or email
- `status` (string): Filter by status - "all", "active", "blocked"
- `sortBy` (string): Sort field - "createdAt", "username", "email"
- `sortOrder` (string): Sort order - "asc", "desc"

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "user_id",
      "username": "player1",
      "email": "player1@example.com",
      "role": "user",
      "isBlocked": false,
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "lastActive": "2024-01-01T12:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "pages": 10
  }
}
```

### POST /users/:userId/block
Block a user account.

**Response:**
```json
{
  "success": true,
  "message": "User blocked successfully",
  "data": {
    "userId": "user_id",
    "isBlocked": true
  }
}
```

### POST /users/:userId/unblock
Unblock a user account.

**Response:**
```json
{
  "success": true,
  "message": "User unblocked successfully",
  "data": {
    "userId": "user_id",
    "isBlocked": false
  }
}
```

### DELETE /users/:userId
Delete a user and all their game sessions.

**Response:**
```json
{
  "success": true,
  "message": "User deleted successfully"
}
```

---

## Games Management

### GET /games
Get all game sessions with pagination and filtering.

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 10)
- `search` (string): Search by user ID
- `status` (string): Filter by status - "all", "active", "cashed_out", "crashed", "jackpot"
- `level` (string): Filter by level - "all", "easy", "medium", "hard"
- `sortBy` (string): Sort field - "createdAt", "betAmount", "currentMultiplier"
- `sortOrder` (string): Sort order - "asc", "desc"

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "game_id",
      "userId": {
        "_id": "user_id",
        "username": "player1",
        "email": "player1@example.com"
      },
      "betAmount": 10,
      "level": "easy",
      "status": "active",
      "currentLane": 5,
      "currentMultiplier": 5.25,
      "crashPoint": 12.45,
      "winnings": 0,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:05:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 500,
    "pages": 50
  }
}
```

### PUT /games/:gameId
Update a game session.

**Request Body:**
```json
{
  "status": "cashed_out",
  "winnings": 52.50,
  "currentLane": 5,
  "currentMultiplier": 5.25
}
```

**Response:**
```json
{
  "success": true,
  "message": "Game updated successfully",
  "data": {
    "_id": "game_id",
    // Updated game object
  }
}
```

### DELETE /games/:gameId
Delete a game session.

**Response:**
```json
{
  "success": true,
  "message": "Game deleted successfully"
}
```

---

## Statistics

### GET /stats
Get comprehensive admin statistics.

**Query Parameters:**
- `timeRange` (string): Time range - "24h", "7d", "30d", "90d" (default: "7d")

**Response:**
```json
{
  "success": true,
  "data": {
    // User Statistics
    "totalUsers": 1000,
    "activeUsers": 850,
    "blockedUsers": 50,
    "adminUsers": 5,
    "newUsers": 25,
    "userRetentionRate": 67.3,
    
    // Game Statistics
    "totalGames": 5000,
    "activeGames": 10,
    "completedGames": 4900,
    "crashedGames": 3430,
    "cashedOutGames": 1420,
    "jackpotGames": 50,
    "averageMultiplier": 2.45,
    
    // Financial Statistics
    "totalRevenue": 50000.00,
    "totalPayouts": 48500.00,
    "houseProfit": 1500.00,
    "averageBetSize": 10.00,
    "actualRTP": 97.0,
    "largestWin": 500.00,
    "largestBet": 100.00,
    "revenueGrowth": 15.2,
    "gamesGrowth": 8.7,
    
    // Level Distribution
    "levelDistribution": {
      "easy": {
        "count": 2500,
        "averageBet": 8.50
      },
      "medium": {
        "count": 2000,
        "averageBet": 12.00
      },
      "hard": {
        "count": 500,
        "averageBet": 25.00
      }
    },
    
    // Crash Point Distribution
    "crashPointDistribution": {
      "under2x": 3500,
      "x2to10x": 1200,
      "x10to50x": 250,
      "over50x": 50
    },
    
    // Time Range Info
    "timeRange": "7d",
    "startDate": "2024-01-01T00:00:00.000Z",
    "endDate": "2024-01-08T00:00:00.000Z"
  }
}
```

---

## Error Responses

### 401 Unauthorized
```json
{
  "success": false,
  "message": "No token provided"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "Admin access required"
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "User not found"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "message": "Internal server error"
}
```

---

## Usage Examples

### Using curl

```bash
# Get all users
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
     http://localhost:5000/api/admin/users

# Block a user
curl -X POST \
     -H "Authorization: Bearer YOUR_JWT_TOKEN" \
     http://localhost:5000/api/admin/users/USER_ID/block

# Get statistics
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
     http://localhost:5000/api/admin/stats?timeRange=30d
```

### Using JavaScript fetch

```javascript
// Get users with filters
const response = await fetch('/api/admin/users?page=1&limit=20&status=active', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

const data = await response.json();
console.log(data);
```

---

## Environment Variables

Add these to your `.env` file:

```env
ADMIN_URL=http://localhost:3001
```

This allows the admin panel running on port 3001 to access the API.
