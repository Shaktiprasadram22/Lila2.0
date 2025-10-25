# Tic-Tac-Toe Multiplayer MVP

A fully functional multiplayer Tic-Tac-Toe mobile game with server-authoritative logic, real-time matchmaking, and leaderboards.

## Tech Stack

- **Backend**: Nakama (TypeScript match handler)
- **Database**: PostgreSQL (bundled with Nakama)
- **Frontend**: React Native (Expo)
- **Real-time Client**: nakama-js
- **Deployment**: Docker Compose (local) → Cloud-ready

## Features

✅ Server-authoritative game logic (no client-side cheating)  
✅ Real-time multiplayer with matchmaking  
✅ Automatic player pairing  
✅ Win/Draw detection  
✅ Leaderboard system  
✅ Multiple concurrent games  
✅ Clean, modern UI

## Project Structure

```
tictactoe-multiplayer/
├── docker-compose.yml          # Nakama + PostgreSQL setup
├── nakama-data/
│   └── local.yml              # Nakama configuration
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── index.ts               # Main server entry point
│   ├── match_tictactoe.ts     # Game logic match handler
│   └── build.sh               # Build script
└── client/
    ├── package.json
    ├── app.json
    ├── App.js                 # Main React Native app
    ├── nakamaClient.js        # Nakama client wrapper
    └── components/
        ├── Board.js           # Game board component
        └── Cell.js            # Cell component
```

## Quick Start

### Prerequisites

- Docker & Docker Compose
- Node.js 18+ and npm
- Expo CLI (`npm install -g expo-cli`)
- Expo Go app on your mobile device (or iOS Simulator/Android Emulator)

### 1. Start the Server

```bash
# Navigate to project root
cd tictactoe-multiplayer

# Start Nakama and PostgreSQL
docker compose up -d

# Wait ~30 seconds for services to initialize
# Check status: docker compose ps
```

### 2. Copy Server Code

```bash
cd server

# Windows
copy main.js index.js

# Mac/Linux
cp main.js index.js

# Verify index.js was created
dir index.js  # Windows
ls -la index.js  # Mac/Linux
```

### 3. Restart Nakama (to load the built code)

```bash
cd ..
docker compose restart nakama

# Check logs to verify module loaded
docker compose logs -f nakama
# You should see: "Tic-Tac-Toe server module loaded"
```

### 4. Configure Client

Edit `client/nakamaClient.js` and update the `HOST` variable:

```javascript
const HOST = '192.168.1.100'; // Replace with your local IP address
```

**How to find your local IP:**
- **Windows**: `ipconfig` → Look for "IPv4 Address"
- **Mac/Linux**: `ifconfig` → Look for "inet" under your network interface
- **Example**: `192.168.1.100` or `10.0.0.5`

⚠️ **Important**: Do NOT use `localhost` or `127.0.0.1` - your mobile device needs to reach your computer's IP.

### 5. Start the Client

```bash
cd client

# Install dependencies
npm install

# Start Expo
npm start
```

### 6. Run on Your Device

1. Install **Expo Go** from App Store (iOS) or Play Store (Android)
2. Scan the QR code shown in your terminal
3. The app will load on your device

**For testing multiplayer:**
- Open the app on two devices (or use one device + simulator)
- Both players tap "Play Online"
- They'll be automatically matched and can play!

## Gameplay Flow

1. **Player opens app** → Sees main menu
2. **Taps "Play Online"** → Connects to Nakama server
3. **Matchmaking** → Finds existing match or creates new one
4. **Waiting** → If first player, waits for opponent
5. **Game starts** → Player X goes first
6. **Real-time play** → Moves are validated server-side
7. **Game ends** → Win/Draw detected, leaderboard updated
8. **Play again** → Start new match or return to menu

## Server Architecture

### Match Handler (`match_tictactoe.ts`)

- **matchInit**: Initialize empty board and game state
- **matchJoinAttempt**: Validate player can join (max 2 players)
- **matchJoin**: Assign X/O to players, start game when both joined
- **matchLoop**: Process moves, validate turns, check win/draw
- **matchLeave**: Handle disconnections, award win to remaining player
- **matchTerminate**: Cleanup on match end

### RPC Functions (`index.ts`)

- **find_match**: Search for open matches or create new one
- **get_leaderboard**: Fetch top players by wins

### Game State

```typescript
{
  board: string[9],        // 'X', 'O', or ''
  playerX: string,         // User ID
  playerO: string,         // User ID
  currentTurn: string,     // User ID of current player
  winner: string | null,
  isDraw: boolean,
  gameOver: boolean,
  moveCount: number
}
```

## Client Architecture

### nakamaClient.js

Singleton service handling:
- Authentication (device ID)
- Socket connection
- Match finding/joining
- Move sending
- Leaderboard fetching

### App.js

Main game component with screens:
- **Menu**: Play Online / Leaderboard
- **Connecting**: Authentication flow
- **Finding Match**: Matchmaking
- **Waiting**: Waiting for opponent
- **Playing**: Active game
- **Game Over**: Results and replay
- **Leaderboard**: Top players

### Components

- **Board**: 3x3 grid container
- **Cell**: Individual cell with X/O display

## Nakama Console

Access the admin console at: **http://localhost:7351**

- **Username**: `admin`
- **Password**: `password`

Features:
- View active matches
- Monitor players
- Check leaderboards
- View server logs

## Deployment to Cloud

### Option 1: Render

1. Create PostgreSQL database on Render
2. Deploy Nakama as Docker service
3. Set environment variables:
   - `DATABASE_URL`
   - `NAKAMA_SERVER_KEY`
4. Update client `HOST` to Render URL

### Option 2: Fly.io

```bash
# Install flyctl
curl -L https://fly.io/install.sh | sh

# Deploy
fly launch
fly deploy
```

### Option 3: DigitalOcean App Platform

1. Connect GitHub repo
2. Configure as Docker app
3. Add PostgreSQL database
4. Deploy

**Client updates for production:**
- Change `HOST` in `nakamaClient.js` to production URL
- Enable SSL: `USE_SSL = true`
- Update `PORT` to `443`

## Troubleshooting

### Server won't start
```bash
# Check Docker is running
docker ps

# View logs
docker compose logs nakama
docker compose logs postgres

# Restart services
docker compose down
docker compose up -d
```

### Client can't connect
- Verify server is running: `docker compose ps`
- Check firewall allows port 7350
- Confirm correct local IP in `nakamaClient.js`
- Ensure phone and computer on same WiFi network

### Match not found
- Check server logs: `docker compose logs -f nakama`
- Verify `index.js` exists in `server/` folder
- Restart Nakama: `docker compose restart nakama`

### TypeScript errors in IDE
These are expected during development. The code will compile correctly with esbuild when you run `npm run build`.

## Development Tips

### Testing Locally

Use two devices or one device + simulator:
```bash
# Terminal 1: Start Expo
cd client && npm start

# Terminal 2: Start iOS Simulator
npm run ios

# Your phone: Scan QR code in Expo Go
```

### Viewing Server Logs

```bash
# Follow logs
docker compose logs -f nakama

# View last 100 lines
docker compose logs --tail=100 nakama
```

### Rebuilding Server

```bash
cd server
npm run build
cd ..
docker compose restart nakama
```

### Resetting Database

```bash
docker compose down -v  # Removes volumes
docker compose up -d
```

## Future Enhancements

- [ ] Player usernames/profiles
- [ ] Friend system
- [ ] Private matches with room codes
- [ ] Game history
- [ ] Elo rating system
- [ ] Tournaments
- [ ] Chat system
- [ ] Animations and sound effects
- [ ] Rematch functionality
- [ ] Spectator mode

## License

MIT License - Feel free to use this project as a starting point for your own multiplayer games!

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review Nakama docs: https://heroiclabs.com/docs/
3. Check Docker logs for server errors
4. Verify network connectivity

---

**Built with ❤️ using Nakama and React Native**
