# 🀄 Mahjong Tracker

A web application to track mahjong game statistics with **shared data across all users**. Everyone sees the same stats in real-time!

## Features

- **Shared Data**: All players see the same statistics (stored in a shared database)
- **Session Tracking**: Add new game sessions with multiple players and their win counts
- **Player Statistics**: View each player's total games played, wins, and win rate
- **Smart Sorting**: Sort players by:
  - Most/Least games played
  - Most/Least wins
  - Highest/Lowest win rate
  - Name (alphabetical)
- **Automatic Calculations**: Automatically calculates total games played per session and updates only participating players
- **Real-time Updates**: Stats auto-refresh every 30 seconds to keep everyone in sync

## Getting Started

### Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the server**:
   ```bash
   npm start
   ```

3. **Open in browser**:
   Navigate to `http://localhost:3000`

### How to Use

1. **Add a New Session**:
   - Enter player names and their win counts for the session
   - Click "+ Add Player" to add more players (up to 4 or however many played)
   - Click "Add Session" to save the session
   
2. **View Statistics**:
   - See all players' stats automatically displayed
   - Use the "Sort by" dropdown to organize players differently
   - Stats automatically refresh every 30 seconds

### How It Works

- When you add a session, the total games played is calculated as the sum of all wins
- Only players who participated in that session get their stats updated
- Players who didn't play remain unaffected
- All data is stored in a SQLite database, shared across all users

## Example

If you had a session with players A, B, C, and D:
- A won 3 games
- B won 2 games
- C won 1 game
- D won 0 games

Total games = 6, and each player's "games played" count increases by 6, while their wins increase by their individual count.

## Deployment

This app can be deployed to any Node.js hosting service. Here are some popular options:

### Railway (Recommended)
1. Push your code to GitHub
2. Go to [Railway](https://railway.app)
3. Create a new project from GitHub
4. Railway will automatically detect Node.js and deploy
5. The database file (`mahjong-data.json`) will persist automatically

### Render
1. Push your code to GitHub
2. Go to [Render](https://render.com)
3. Create a new Web Service
4. Connect your GitHub repo
5. Build command: `npm install`
6. Start command: `npm start`
7. Note: Render supports persistent disk storage, so the JSON file will persist

### Heroku
1. Install Heroku CLI
2. `heroku create your-app-name`
3. `git push heroku main`
4. Note: Heroku uses ephemeral filesystem, so the JSON file won't persist between restarts. Consider using Heroku Postgres for production.

### Other Options
- **Fly.io**: Great for simple deployments
- **DigitalOcean App Platform**: Easy deployment with databases
- **Vercel/Netlify**: These are for static sites, so you'd need to use their serverless functions

### Environment Variables
- `PORT`: Server port (defaults to 3000 if not set)

## Technical Details

- **Backend**: Node.js with Express
- **Database**: JSON file-based storage (simple, no dependencies, works everywhere)
- **Frontend**: Pure HTML, CSS, and JavaScript
- **API**: RESTful API with endpoints for players and sessions

## API Endpoints

- `GET /api/players` - Get all players
- `POST /api/sessions` - Add a new session
- `GET /api/players/:name` - Get a specific player
- `DELETE /api/players/:name` - Delete a player
- `GET /api/health` - Health check

## Database

The app uses a JSON file (`mahjong-data.json`) for storage. This works great for:
- Simple deployments (no database setup needed)
- Small to medium datasets
- All hosting platforms that support file persistence

For production with high traffic or large datasets, you can easily migrate to:
- PostgreSQL (supported by most hosting platforms)
- MongoDB
- Any other database by updating the `server.js` database functions

## Development

To run in development mode with auto-reload:
```bash
npm run dev
```

(Requires `nodemon` to be installed globally or as a dev dependency)

