const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'mahjong-data.json');

// Password for editing/deleting
const EDIT_PASSWORD = 'Digilantes';

// Middleware
app.use(cors());
app.use(express.json());

// Database helper functions
async function loadDatabase() {
    try {
        const data = await fs.readFile(DB_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        // If file doesn't exist, return empty database
        if (error.code === 'ENOENT') {
            return { players: {} };
        }
        throw error;
    }
}

async function saveDatabase(data) {
    await fs.writeFile(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// Helper function to find player by name (case-insensitive)
function findPlayerByName(data, name) {
    const normalizedName = name.toLowerCase();
    for (const [key, value] of Object.entries(data.players)) {
        if (key.toLowerCase() === normalizedName) {
            return key; // Return the actual key (with original casing)
        }
    }
    return null;
}

// Initialize player if doesn't exist (case-insensitive)
function ensurePlayer(data, name) {
    const existingKey = findPlayerByName(data, name);
    if (existingKey) {
        return existingKey; // Return the existing key with original casing
    }
    // Store with the name as provided (first occurrence)
    data.players[name] = {
        wins: 0,
        games_played: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
    };
    return name;
}

// API Routes

// Get all players
app.get('/api/players', async (req, res) => {
    try {
        const data = await loadDatabase();
        const players = Object.entries(data.players).map(([name, stats]) => ({
            name,
            ...stats
        }));
        res.json(players);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Add a new session
app.post('/api/sessions', verifyPassword, async (req, res) => {
    try {
        const { sessionData } = req.body;
        
        if (!sessionData || typeof sessionData !== 'object') {
            return res.status(400).json({ error: 'Invalid session data' });
        }
        
        // Calculate total games played in this session (sum of all wins)
        const totalWins = Object.values(sessionData).reduce((sum, wins) => sum + parseInt(wins) || 0, 0);
        
        if (totalWins === 0) {
            return res.status(400).json({ error: 'Session must have at least one win' });
        }
        
        // Load database
        const data = await loadDatabase();
        
        // Update each player's stats
        Object.entries(sessionData).forEach(([name, wins]) => {
            const winsNum = parseInt(wins) || 0;
            if (winsNum < 0) {
                throw new Error('Win count cannot be negative');
            }
            
            // Ensure player exists (case-insensitive, returns actual key)
            const actualKey = ensurePlayer(data, name);
            
            // Update player stats using the actual key (with original casing)
            data.players[actualKey].wins += winsNum;
            data.players[actualKey].games_played += totalWins;
            data.players[actualKey].updated_at = new Date().toISOString();
        });
        
        // Save database
        await saveDatabase(data);
        
        // Return updated players
        const players = Object.entries(data.players).map(([name, stats]) => ({
            name,
            ...stats
        }));
        
        res.json({ success: true, players });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get a specific player
app.get('/api/players/:name', async (req, res) => {
    try {
        const data = await loadDatabase();
        const playerName = decodeURIComponent(req.params.name);
        const actualKey = findPlayerByName(data, playerName);
        
        if (!actualKey) {
            return res.status(404).json({ error: 'Player not found' });
        }
        
        res.json({ name: actualKey, ...data.players[actualKey] });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Password verification middleware for edit/delete operations
function verifyPassword(req, res, next) {
    const { password } = req.body;
    if (password !== EDIT_PASSWORD) {
        return res.status(401).json({ error: 'Invalid password' });
    }
    next();
}

// Update a player's stats
app.put('/api/players/:name', verifyPassword, async (req, res) => {
    try {
        const { wins, games_played } = req.body;
        const playerName = decodeURIComponent(req.params.name);
        
        if (wins === undefined || games_played === undefined) {
            return res.status(400).json({ error: 'Wins and games_played are required' });
        }
        
        const winsNum = parseInt(wins);
        const gamesNum = parseInt(games_played);
        
        if (isNaN(winsNum) || isNaN(gamesNum) || winsNum < 0 || gamesNum < 0) {
            return res.status(400).json({ error: 'Wins and games_played must be non-negative numbers' });
        }
        
        const data = await loadDatabase();
        
        // Find player case-insensitively
        const actualKey = findPlayerByName(data, playerName);
        if (!actualKey) {
            return res.status(404).json({ error: 'Player not found' });
        }
        
        // Update player stats using the actual key (with original casing)
        data.players[actualKey].wins = winsNum;
        data.players[actualKey].games_played = gamesNum;
        data.players[actualKey].updated_at = new Date().toISOString();
        
        await saveDatabase(data);
        
        res.json({ success: true, player: { name: actualKey, ...data.players[actualKey] } });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete a player (optional - for admin use)
app.delete('/api/players/:name', verifyPassword, async (req, res) => {
    try {
        const data = await loadDatabase();
        const playerName = decodeURIComponent(req.params.name);
        
        // Find player case-insensitively
        const actualKey = findPlayerByName(data, playerName);
        if (!actualKey) {
            return res.status(404).json({ error: 'Player not found' });
        }
        
        delete data.players[actualKey];
        await saveDatabase(data);
        
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve static files AFTER API routes (important for proper routing)
app.use(express.static(__dirname));

// Start server
app.listen(PORT, () => {
    console.log(`🀄 Mahjong Tracker server running on port ${PORT}`);
    console.log(`Open http://localhost:${PORT} in your browser`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\nShutting down gracefully...');
    process.exit(0);
});
