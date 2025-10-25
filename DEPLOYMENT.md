# Cloud Deployment Guide

## Prerequisites

- Working local setup (test first!)
- Git repository
- Cloud provider account

---

## Option 1: Render (Recommended for beginners)

### Step 1: Create PostgreSQL Database

1. Go to [render.com](https://render.com) → Sign up/Login
2. Click **New** → **PostgreSQL**
3. Name: `tictactoe-db`
4. Region: Choose closest to your users
5. Plan: **Free** (for testing)
6. Click **Create Database**
7. Copy the **Internal Database URL**

### Step 2: Deploy Nakama Server

1. Click **New** → **Web Service**
2. Connect your GitHub repository
3. Configure:
   - **Name**: `tictactoe-server`
   - **Region**: Same as database
   - **Branch**: `main`
   - **Root Directory**: Leave empty
   - **Runtime**: **Docker**
   - **Plan**: **Starter** ($7/month)

4. Add Environment Variables:
   ```
   DATABASE_URL=<paste Internal Database URL>
   NAKAMA_SERVER_KEY=your-secret-key-here
   ```

5. Click **Create Web Service**

### Step 3: Update Client

Edit `client/nakamaClient.js`:
```javascript
const SERVER_KEY = 'your-secret-key-here'; // Same as above
const HOST = 'tictactoe-server.onrender.com'; // Your Render URL
const PORT = '443';
const USE_SSL = true;
```

### Step 4: Rebuild and Deploy Client

```bash
cd client
npm install
npm start
```

---

## Option 2: Fly.io (Best performance)

### Step 1: Install Fly CLI

```bash
# Windows (PowerShell)
iwr https://fly.io/install.ps1 -useb | iex

# Mac/Linux
curl -L https://fly.io/install.sh | sh
```

### Step 2: Login and Initialize

```bash
fly auth login
cd tictactoe-multiplayer
fly launch
```

Answer prompts:
- App name: `tictactoe-multiplayer`
- Region: Choose closest
- PostgreSQL: **Yes** → Development
- Deploy now: **No**

### Step 3: Configure

Create `fly.toml`:
```toml
app = "tictactoe-multiplayer"
primary_region = "sjc"

[build]
  dockerfile = "Dockerfile"

[env]
  NAKAMA_SERVER_KEY = "your-secret-key"

[[services]]
  internal_port = 7350
  protocol = "tcp"

  [[services.ports]]
    port = 443
    handlers = ["tls"]

  [[services.ports]]
    port = 7350
```

### Step 4: Create Dockerfile

Create `Dockerfile` in project root:
```dockerfile
FROM heroiclabs/nakama:3.17.1

COPY server/index.js /nakama/data/modules/
COPY nakama-data/local.yml /nakama/data/

CMD ["/nakama/nakama", "--config", "/nakama/data/local.yml"]
```

### Step 5: Deploy

```bash
fly deploy
fly open
```

### Step 6: Update Client

```javascript
const HOST = 'tictactoe-multiplayer.fly.dev';
const PORT = '443';
const USE_SSL = true;
```

---

## Option 3: DigitalOcean App Platform

### Step 1: Create App

1. Go to [DigitalOcean](https://cloud.digitalocean.com)
2. Click **Create** → **Apps**
3. Connect GitHub repository
4. Select branch: `main`

### Step 2: Configure Components

**Database:**
- Type: PostgreSQL
- Plan: Basic ($15/month)

**Web Service:**
- Name: `nakama-server`
- Type: Docker
- Dockerfile path: `Dockerfile`
- HTTP Port: 7350
- Plan: Basic ($5/month)

### Step 3: Environment Variables

```
DATABASE_URL=${db.DATABASE_URL}
NAKAMA_SERVER_KEY=your-secret-key
```

### Step 4: Deploy

Click **Create Resources** → Wait for deployment

### Step 5: Update Client

```javascript
const HOST = 'nakama-server-xxxxx.ondigitalocean.app';
const PORT = '443';
const USE_SSL = true;
```

---

## Option 4: AWS (Advanced)

### Services Needed:
- **RDS**: PostgreSQL database
- **ECS/Fargate**: Container hosting
- **ALB**: Load balancer
- **ECR**: Container registry

### Estimated Cost: $30-50/month

Detailed AWS guide: https://heroiclabs.com/docs/nakama/getting-started/docker/aws/

---

## Post-Deployment Checklist

### 1. Test Server

```bash
curl https://your-server-url.com/
# Should return Nakama info
```

### 2. Test Client Connection

- Update `nakamaClient.js` with production URL
- Run `npm start` in client folder
- Test on device
- Verify matchmaking works

### 3. Monitor Logs

**Render:**
```
Dashboard → Logs tab
```

**Fly.io:**
```bash
fly logs
```

**DigitalOcean:**
```
App → Runtime Logs
```

### 4. Set Up SSL (if needed)

Most platforms handle SSL automatically. If not:
- Use Let's Encrypt
- Configure in Nakama config
- Update client to use SSL

### 5. Database Backups

**Render**: Automatic daily backups on paid plans

**Fly.io**:
```bash
fly postgres backup create
```

**DigitalOcean**: Automatic daily backups

---

## Performance Optimization

### 1. Enable Connection Pooling

In Nakama config:
```yaml
database:
  max_open_conns: 100
  max_idle_conns: 10
```

### 2. Scale Horizontally

- Add more Nakama instances
- Use load balancer
- Enable session migration

### 3. CDN for Client

- Deploy client to Vercel/Netlify
- Use CloudFlare for caching
- Optimize assets

### 4. Database Optimization

- Add indexes on leaderboard queries
- Enable query caching
- Use read replicas for high traffic

---

## Monitoring & Analytics

### 1. Nakama Console

Access at: `https://your-server-url.com:7351`
- View active players
- Monitor matches
- Check server health

### 2. Application Metrics

Track:
- Active users
- Match duration
- Win rates
- Server response time

### 3. Error Tracking

Integrate:
- Sentry for error tracking
- LogRocket for session replay
- Datadog for infrastructure monitoring

---

## Security Best Practices

### 1. Change Default Credentials

In `local.yml`:
```yaml
console:
  username: "your-admin-username"
  password: "strong-password-here"
  signing_key: "random-32-char-key"
```

### 2. Use Environment Variables

Never commit:
- Database passwords
- API keys
- Server keys

### 3. Enable Rate Limiting

```yaml
socket:
  max_message_size_bytes: 4096
  ping_period_ms: 10000
```

### 4. Firewall Rules

- Only allow ports 7350 (game) and 7351 (console)
- Restrict console access to your IP
- Use VPN for admin access

---

## Troubleshooting

### Server won't start
- Check environment variables
- Verify database connection
- Review logs for errors

### Client can't connect
- Verify SSL is enabled
- Check firewall rules
- Test with curl

### High latency
- Choose region closer to users
- Enable CDN
- Optimize database queries

### Database connection errors
- Check connection string
- Verify database is running
- Increase connection pool

---

## Cost Estimates

### Development (Free Tier)
- Render: Free PostgreSQL + $7/month web service
- **Total: $7/month**

### Production (Small Scale)
- Render: $15/month PostgreSQL + $25/month web service
- **Total: $40/month**
- Supports: ~1000 concurrent users

### Production (Medium Scale)
- DigitalOcean: $15/month DB + $24/month app
- **Total: $39/month**
- Supports: ~5000 concurrent users

### Production (Large Scale)
- AWS: $50/month RDS + $100/month ECS
- **Total: $150/month**
- Supports: ~50,000 concurrent users

---

## Support Resources

- **Nakama Docs**: https://heroiclabs.com/docs/
- **Discord**: https://discord.gg/heroiclabs
- **GitHub**: https://github.com/heroiclabs/nakama
- **Forum**: https://forum.heroiclabs.com/

---

**Ready to deploy? Start with Render for the easiest setup!**
