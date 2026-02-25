const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const { spawn, exec } = require('child_process');
const { captureScreen } = require('./capture');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*", methods: ["GET", "POST"] }
});

const PORT = 3000;
const PASSWORD = "User123";
const ADMIN_PASSWORD = "admin123";
const SETTINGS_FILE = path.join(__dirname, 'settings.json');

// State
let tunnelUrl = null;
let isStreaming = false;
let streamInterval = null;
const startTime = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });

// Persistent Device management
let persistentDevices = {};
try {
    if (fs.existsSync(SETTINGS_FILE)) {
        const data = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
        persistentDevices = data.persistentDevices || {};
        console.log(`✅ Loaded ${Object.keys(persistentDevices).length} devices from settings`);
    }
} catch (err) {
    console.error("Failed to load settings:", err);
}

function saveSettings() {
    try {
        fs.writeFileSync(SETTINGS_FILE, JSON.stringify({ persistentDevices }, null, 2));
    } catch (err) {
        console.error("Failed to save settings:", err);
    }
}

const activeConnections = new Map();

app.use(express.static(path.join(__dirname, '../client/dist')));

// Status endpoint for heartbeat
app.get('/api/status', (req, res) => {
    // Return status along with current tunnel URL
    res.json({
        online: true,
        startTime,
        tunnelUrl,
        isStreaming,
        viewerCount: activeConnections.size,
        timestamp: new Date().toISOString()
    });
});

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/dist/index.html'));
});

function startStreaming() {
    if (isStreaming) return;
    isStreaming = true;
    console.log('📺 Screen streaming started');

    streamInterval = setInterval(async () => {
        const viewers = Array.from(activeConnections.values()).filter(d => d.status === 'allowed');
        if (viewers.length === 0) return;

        const imgBuffer = await captureScreen();
        if (imgBuffer) {
            const frame = `data:image/jpeg;base64,${imgBuffer.toString('base64')}`;
            activeConnections.forEach((device, socketId) => {
                if (device.status === 'allowed') {
                    io.to(socketId).emit('screen_frame', frame);
                }
            });
        }
    }, 1000 / 15);
}

function stopStreaming() {
    if (!isStreaming) return;
    isStreaming = false;
    if (streamInterval) clearInterval(streamInterval);
    console.log('📺 Screen streaming stopped');
}

io.on('connection', (socket) => {
    const ip = socket.handshake.headers['x-forwarded-for'] || socket.handshake.address;
    console.log(`Client connected: ${socket.id} from ${ip}`);

    socket.emit('server_info', { startTime, tunnelUrl });

    socket.on('login', (pwd) => {
        if (pwd === PASSWORD) {
            const deviceName = (socket.handshake.headers['user-agent'] || 'Unknown Device').substring(0, 50);
            const savedDevice = persistentDevices[ip];
            const deviceStatus = savedDevice ? savedDevice.status : 'pending';

            persistentDevices[ip] = {
                status: deviceStatus,
                name: deviceName,
                lastSeen: new Date().toLocaleString()
            };
            saveSettings();

            activeConnections.set(socket.id, {
                ip,
                name: deviceName,
                status: deviceStatus,
                connectedAt: new Date().toLocaleTimeString()
            });

            socket.emit('login_success');

            if (deviceStatus === 'allowed') {
                socket.emit('access_granted');
                startStreaming();
            } else if (deviceStatus === 'blocked') {
                socket.emit('access_blocked');
            } else {
                socket.emit('access_pending');
            }

            io.to('admin_room').emit('devices_update', getDeviceList());
        } else {
            socket.emit('login_fail');
        }
    });

    socket.on('admin_login', (pwd) => {
        if (pwd === ADMIN_PASSWORD) {
            socket.join('admin_room');
            socket.emit('admin_login_success');
            socket.emit('devices_update', getDeviceList());
            socket.emit('server_status', { tunnelUrl, startTime, isStreaming });
        } else {
            socket.emit('admin_login_fail');
        }
    });

    socket.on('allow_device', (identifier) => {
        let targetIp = identifier;
        const active = activeConnections.get(identifier);
        if (active) {
            targetIp = active.ip;
            active.status = 'allowed';
            io.to(identifier).emit('access_granted');
            startStreaming();
        }
        if (persistentDevices[targetIp]) {
            persistentDevices[targetIp].status = 'allowed';
            saveSettings();
        }
        io.to('admin_room').emit('devices_update', getDeviceList());
    });

    socket.on('block_device', (identifier) => {
        let targetIp = identifier;
        const active = activeConnections.get(identifier);
        if (active) {
            targetIp = active.ip;
            active.status = 'blocked';
            io.to(identifier).emit('access_blocked');
        }
        if (persistentDevices[targetIp]) {
            persistentDevices[targetIp].status = 'blocked';
            saveSettings();
        }
        io.to('admin_room').emit('devices_update', getDeviceList());
    });

    socket.on('disconnect', () => {
        activeConnections.delete(socket.id);
        io.to('admin_room').emit('devices_update', getDeviceList());
        const allowedCount = Array.from(activeConnections.values()).filter(d => d.status === 'allowed').length;
        if (allowedCount === 0) stopStreaming();
    });
});

function getDeviceList() {
    const onlineIps = new Map();
    activeConnections.forEach((val, key) => onlineIps.set(val.ip, key));
    return Object.keys(persistentDevices).map(ip => {
        const data = persistentDevices[ip];
        const isOnline = onlineIps.has(ip);
        return {
            id: isOnline ? onlineIps.get(ip) : ip,
            ip: ip,
            name: data.name,
            status: data.status,
            online: isOnline,
            lastSeen: data.lastSeen
        };
    });
}

/**
 * 🔗 Cloudflare Tunnel Initializer (Free & Unlimited)
 */
function startCloudflareTunnel() {
    console.log("🔗 Starting Cloudflare Tunnel (Unlimited Bandwidth)...");

    // Command: npx cloudflared tunnel --url http://localhost:PORT
    const cf = spawn('npx', ['cloudflared', 'tunnel', '--url', `http://localhost:${PORT}`], {
        shell: true
    });

    cf.stderr.on('data', (data) => {
        const output = data.toString();
        // Look for the .trycloudflare.com URL in the logs
        const match = output.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
        if (match && !tunnelUrl) {
            tunnelUrl = match[0];
            console.log(`\n🌍 YOUR NEW FREE UNLIMITED URL: ${tunnelUrl}\n`);

            // 🔔 Magic Discovery Notification (ntfy.sh)
            const topic = `your ntfy name`;
            fetch(`https://ntfy.sh/${topic}`, {
                method: 'POST',
                body: tunnelUrl,
                headers: { 'Title': 'DISCOVERY' }
            }).then(() => console.log(`📡 Discovery link sent to: https://ntfy.sh/${topic}`))
                .catch(e => console.error(`❌ Discovery failed: ${e.message}`));

            io.to('admin_room').emit('server_status', { tunnelUrl, startTime, isStreaming });
        }
    });

    cf.on('close', (code) => {
        console.log(`❌ Tunnel process exited with code ${code}. Restarting...`);
        tunnelUrl = null;
        setTimeout(startCloudflareTunnel, 5000);
    });
}

server.listen(PORT, async () => {
    console.log(`\n🚀 Parental Monitor Server (PRO EDITION)`);
    console.log(`   Started: ${startTime}`);
    console.log(`   Local: http://localhost:${PORT}`);
    console.log(`   Admin: http://localhost:${PORT}/admin`);

    startCloudflareTunnel();
    require('./startup').enableAutostart();
});
