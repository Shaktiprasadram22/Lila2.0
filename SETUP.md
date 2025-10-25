# Quick Setup Guide

## Step 1: Start Server (5 minutes)

```bash
# In project root
cd tictactoe-multiplayer

# Start Nakama + PostgreSQL
docker compose up -d

# Wait 30 seconds for initialization
```

## Step 2: Copy Server Code (1 minute)

```bash
cd server

# Windows
copy main.js index.js

# Mac/Linux
cp main.js index.js

cd ..

# Restart Nakama to load code
docker compose restart nakama

# Verify in logs (should see "Tic-Tac-Toe server module loaded")
docker compose logs -f nakama
```

## Step 3: Configure Client (1 minute)

1. Find your local IP address:
   - **Windows**: Open CMD → `ipconfig` → Look for "IPv4 Address"
   - **Mac**: Open Terminal → `ifconfig | grep "inet "` → Look for 192.168.x.x
   - **Linux**: `ip addr show` → Look for inet 192.168.x.x

2. Edit `client/nakamaClient.js`:
   ```javascript
   const HOST = '192.168.1.100'; // Replace with YOUR IP
   ```

## Step 4: Start Client (3 minutes)

```bash
cd client
npm install
npm start
```

## Step 5: Test on Device

1. Install **Expo Go** app on your phone
2. Scan QR code from terminal
3. Tap "Play Online"
4. Test with second device or simulator!

## Troubleshooting

**Server won't start:**
```bash
docker compose down
docker compose up -d
```

**Client can't connect:**
- Check firewall allows port 7350
- Verify phone and computer on same WiFi
- Confirm IP address is correct

**Need to rebuild server:**
```bash
cd server && npm run build && cd ..
docker compose restart nakama
```

## Ports Used

- **7350**: Nakama game server (client connects here)
- **7351**: Nakama console (http://localhost:7351)
- **5432**: PostgreSQL database

## Next Steps

- View admin console: http://localhost:7351 (admin/password)
- Check active matches and leaderboard
- Test multiplayer with 2 devices
- Deploy to cloud when ready!
