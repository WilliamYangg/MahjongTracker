// API base URL - defaults to current origin
const API_BASE = window.location.origin;

// Data storage
let playersData = [];

// Load data from API
async function loadData() {
    try {
        const response = await fetch(`${API_BASE}/api/players`);
        if (!response.ok) throw new Error('Failed to load players');
        const players = await response.json();
        playersData = players;
    } catch (error) {
        console.error('Error loading data:', error);
        showError('Failed to load player data. Please refresh the page.');
    }
}

// Calculate win rate
function calculateWinRate(wins, games) {
    if (games === 0) return 0;
    return ((wins / games) * 100).toFixed(1);
}

// Add a new session
async function addSession(sessionData, password) {
    try {
        const response = await fetch(`${API_BASE}/api/sessions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ sessionData, password }),
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(errorData.error || 'Failed to add session');
        }
        
        const result = await response.json();
        playersData = result.players;
        renderStats();
        return true;
    } catch (error) {
        console.error('Error adding session:', error);
        showError(error.message || 'Failed to add session. Please try again.');
        return false;
    }
}

// Render player statistics
function renderStats() {
    const container = document.getElementById('stats-container');
    const sortBy = document.getElementById('sort-select').value;
    
    if (playersData.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <h3>No players yet</h3>
                <p>Add a session to start tracking!</p>
            </div>
        `;
        return;
    }
    
    // Map database fields to display format
    let players = playersData.map(player => ({
        name: player.name,
        wins: player.wins,
        gamesPlayed: player.games_played,
        winRate: parseFloat(calculateWinRate(player.wins, player.games_played))
    }));
    
    // Apply sorting
    switch(sortBy) {
        case 'games':
            players.sort((a, b) => b.gamesPlayed - a.gamesPlayed);
            break;
        case 'games-asc':
            players.sort((a, b) => a.gamesPlayed - b.gamesPlayed);
            break;
        case 'wins':
            players.sort((a, b) => b.wins - a.wins);
            break;
        case 'wins-asc':
            players.sort((a, b) => a.wins - b.wins);
            break;
        case 'winrate':
            players.sort((a, b) => b.winRate - a.winRate);
            break;
        case 'winrate-asc':
            players.sort((a, b) => a.winRate - b.winRate);
            break;
        case 'name':
            players.sort((a, b) => a.name.localeCompare(b.name));
            break;
    }
    
    container.innerHTML = players.map(player => `
        <div class="stat-card">
            <h3>${escapeHtml(player.name)}</h3>
            <div class="stat-row">
                <span class="stat-label">Games Played:</span>
                <span class="stat-value">${player.gamesPlayed}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Total Wins:</span>
                <span class="stat-value">${player.wins}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Win Rate:</span>
                <span class="stat-value win-rate">${player.winRate}%</span>
            </div>
            <button class="edit-player-btn" data-player-name="${escapeHtml(player.name)}" data-wins="${player.wins}" data-games="${player.gamesPlayed}">Edit</button>
        </div>
    `).join('');
    
    // Add event listeners to edit buttons
    document.querySelectorAll('.edit-player-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const playerName = btn.getAttribute('data-player-name');
            const wins = btn.getAttribute('data-wins');
            const games = btn.getAttribute('data-games');
            openEditDialog(playerName, parseInt(wins), parseInt(games));
        });
    });
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Add player input row
function addPlayerRow() {
    const container = document.querySelector('.players-input');
    const row = document.createElement('div');
    row.className = 'player-row';
    row.innerHTML = `
        <input type="text" class="player-name" placeholder="Player name" />
        <input type="number" class="player-wins" placeholder="Wins" min="0" />
        <button type="button" class="remove-player-btn">Remove</button>
    `;
    
    // Add remove functionality
    row.querySelector('.remove-player-btn').addEventListener('click', () => {
        row.remove();
    });
    
    container.appendChild(row);
}

// Show error message
function showError(message) {
    // You could replace this with a nicer notification system
    alert(message);
}

// Open edit dialog
function openEditDialog(playerName, wins, games) {
    document.getElementById('edit-player-name').value = playerName;
    document.getElementById('edit-player-wins').value = wins;
    document.getElementById('edit-player-games').value = games;
    document.getElementById('edit-section').style.display = 'block';
    document.getElementById('edit-section').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Close edit dialog
function closeEditDialog() {
    document.getElementById('edit-section').style.display = 'none';
    document.getElementById('edit-player-name').value = '';
    document.getElementById('edit-player-wins').value = '';
    document.getElementById('edit-player-games').value = '';
    document.getElementById('edit-password').value = '';
}

// Update player stats
async function updatePlayer(playerName, wins, games, password) {
    try {
        const response = await fetch(`${API_BASE}/api/players/${encodeURIComponent(playerName)}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ wins, games_played: games, password }),
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(errorData.error || 'Failed to update player');
        }
        
        const result = await response.json();
        await loadData();
        renderStats();
        closeEditDialog();
        return true;
    } catch (error) {
        console.error('Error updating player:', error);
        showError(error.message || 'Failed to update player. Please try again.');
        return false;
    }
}

// Delete player
async function deletePlayer(playerName, password) {
    if (!confirm(`Are you sure you want to delete ${playerName}? This cannot be undone.`)) {
        return false;
    }
    
    try {
        const response = await fetch(`${API_BASE}/api/players/${encodeURIComponent(playerName)}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ password }),
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(errorData.error || 'Failed to delete player');
        }
        
        await loadData();
        renderStats();
        closeEditDialog();
        return true;
    } catch (error) {
        console.error('Error deleting player:', error);
        showError(error.message || 'Failed to delete player. Please try again.');
        return false;
    }
}

// Handle form submission
async function handleAddSession() {
    const playerRows = document.querySelectorAll('.player-row');
    const sessionData = {};
    let hasError = false;
    const password = document.getElementById('session-password').value;
    
    if (!password) {
        showError('Password is required to add a session.');
        return;
    }
    
    playerRows.forEach(row => {
        const nameInput = row.querySelector('.player-name');
        const winsInput = row.querySelector('.player-wins');
        const name = nameInput.value.trim();
        const wins = winsInput.value.trim();
        
        if (name && wins !== '') {
            const winsNum = parseInt(wins);
            if (winsNum >= 0) {
                sessionData[name] = winsNum;
            } else {
                hasError = true;
            }
        }
    });
    
    if (Object.keys(sessionData).length === 0) {
        showError('Please add at least one player with valid data.');
        return;
    }
    
    if (hasError) {
        showError('Please enter valid win counts (0 or greater).');
        return;
    }
    
    // Disable button during submission
    const btn = document.getElementById('add-session-btn');
    btn.disabled = true;
    btn.textContent = 'Adding...';
    
    // Add the session
    const success = await addSession(sessionData, password);
    
    if (success) {
        // Clear the form but keep at least one row
        playerRows.forEach((row, index) => {
            if (index === 0) {
                // Keep first row but clear it
                row.querySelector('.player-name').value = '';
                row.querySelector('.player-wins').value = '';
            } else {
                row.remove();
            }
        });
        
        // Clear password field
        document.getElementById('session-password').value = '';
        
        // Show success message
        btn.textContent = '✓ Added!';
        btn.style.background = '#28a745';
        setTimeout(() => {
            btn.textContent = 'Add Session';
            btn.style.background = '';
            btn.disabled = false;
        }, 2000);
    } else {
        // Re-enable button on error
        btn.textContent = 'Add Session';
        btn.disabled = false;
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', async () => {
    // Load data and render stats
    await loadData();
    renderStats();
    
    // Add initial player row
    addPlayerRow();
    
    // Event listeners
    document.getElementById('add-player-btn').addEventListener('click', addPlayerRow);
    document.getElementById('add-session-btn').addEventListener('click', handleAddSession);
    document.getElementById('sort-select').addEventListener('change', renderStats);
    
    // Edit section event listeners
    document.getElementById('save-edit-btn').addEventListener('click', async () => {
        const playerName = document.getElementById('edit-player-name').value;
        const wins = parseInt(document.getElementById('edit-player-wins').value) || 0;
        const games = parseInt(document.getElementById('edit-player-games').value) || 0;
        const password = document.getElementById('edit-password').value;
        
        if (!password) {
            showError('Password is required to save changes.');
            return;
        }
        
        if (wins < 0 || games < 0) {
            showError('Wins and games played cannot be negative.');
            return;
        }
        
        if (wins > games) {
            if (!confirm(`Warning: Wins (${wins}) is greater than games played (${games}). This is unusual. Continue anyway?`)) {
                return;
            }
        }
        
        const btn = document.getElementById('save-edit-btn');
        btn.disabled = true;
        btn.textContent = 'Saving...';
        
        const success = await updatePlayer(playerName, wins, games, password);
        
        btn.textContent = 'Save Changes';
        btn.disabled = false;
    });
    
    document.getElementById('cancel-edit-btn').addEventListener('click', closeEditDialog);
    document.getElementById('delete-player-btn').addEventListener('click', async () => {
        const playerName = document.getElementById('edit-player-name').value;
        const password = document.getElementById('edit-password').value;
        
        if (!password) {
            showError('Password is required to delete a player.');
            return;
        }
        
        const btn = document.getElementById('delete-player-btn');
        btn.disabled = true;
        btn.textContent = 'Deleting...';
        
        await deletePlayer(playerName, password);
        
        btn.textContent = 'Delete Player';
        btn.disabled = false;
    });
    
    // Allow Enter key to submit
    document.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && (e.target.classList.contains('player-name') || e.target.classList.contains('player-wins'))) {
            handleAddSession();
        }
    });
    
    // Auto-refresh stats every 30 seconds to keep data in sync
    setInterval(async () => {
        await loadData();
        renderStats();
    }, 30000);
});

