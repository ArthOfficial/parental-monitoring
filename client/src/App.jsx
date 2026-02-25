import { useState, useEffect, useCallback, useRef } from 'react';
import io from 'socket.io-client';
import './App.css';

// 🚀 Improved URL detection
const getInitialUrl = () => {
  const currentHost = window.location.hostname;
  const currentOrigin = window.location.origin;

  // If we are on a real domain (Cloudflare/Ngrok), use the current origin.
  if (currentHost !== 'localhost' && currentHost !== '127.0.0.1') {
    return currentOrigin;
  }

  // If we are on localhost, try to reuse saved URL or fallback to local server.
  return localStorage.getItem('serverUrl') || 'http://localhost:3000';
};

const INITIAL_URL = getInitialUrl();

// Shared Socket Options to ensure consistency on Cloudflare
const SOCKET_OPTIONS = {
  path: '/socket.io',
  transports: ['websocket', 'polling'],
  reconnectionAttempts: 10,
  reconnectionDelay: 2000
};

function App() {
  const path = window.location.pathname;
  if (path === '/admin') return <AdminPanel />;
  return <ParentViewer />;
}

// ✅ Toast Component
function Toast({ message, type, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`toast ${type}`}>
      {type === 'success' ? '✅' : '❌'} {message}
    </div>
  );
}

// 📱 Parent Viewer Component
function ParentViewer() {
  const [serverUrl, setServerUrl] = useState(INITIAL_URL);
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [accessStatus, setAccessStatus] = useState('login');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [screenSrc, setScreenSrc] = useState(null);
  const [error, setError] = useState('');
  const [toasts, setToasts] = useState([]);
  const [isSettingUrl, setIsSettingUrl] = useState(false);
  const [tempUrl, setTempUrl] = useState(serverUrl);
  const [discoveryStatus, setDiscoveryStatus] = useState('Idle');

  const socketRef = useRef(null);

  const addToast = useCallback((message, type) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // 🪄 Magic Auto-Discovery
  const discoverUrl = useCallback(async () => {
    setDiscoveryStatus('Searching...');
    try {
      const response = await fetch('your ntfy name/json?poll=1&limit=1');
      const text = await response.text();
      const lines = text.trim().split('\n');

      if (lines.length > 0) {
        const latest = JSON.parse(lines[lines.length - 1]);
        if (latest.message && latest.message.startsWith('https://')) {
          const newUrl = latest.message.trim();
          if (newUrl !== serverUrl) {
            setServerUrl(newUrl);
            setTempUrl(newUrl);
            localStorage.setItem('serverUrl', newUrl);
            setDiscoveryStatus('Synced ✅');
            addToast('Magic Sync successful!', 'success');
          } else {
            setDiscoveryStatus('Up to date');
          }
        } else {
          setDiscoveryStatus('No link found');
        }
      }
    } catch (e) {
      setDiscoveryStatus('Sync Failed ❌');
    }
  }, [serverUrl, addToast]);

  useEffect(() => {
    discoverUrl();
  }, [discoverUrl]);

  // Heartbeat state
  const [laptopStatus, setLaptopStatus] = useState({ online: false, lastCheck: null, startTime: null });

  const checkHeartbeat = useCallback(async () => {
    if (!serverUrl) return;
    try {
      const response = await fetch(`${serverUrl}/api/status`, {
        method: 'GET',
        signal: AbortSignal.timeout(4000)
      });
      const data = await response.json();
      setLaptopStatus({
        online: true,
        lastCheck: new Date().toLocaleTimeString(),
        startTime: data.startTime,
        tunnelUrl: data.tunnelUrl
      });
    } catch (err) {
      setLaptopStatus(prev => ({ ...prev, online: false, lastCheck: new Date().toLocaleTimeString() }));
    }
  }, [serverUrl]);

  useEffect(() => {
    checkHeartbeat();
    const interval = setInterval(checkHeartbeat, 5000);
    return () => clearInterval(interval);
  }, [checkHeartbeat]);

  useEffect(() => {
    if (!serverUrl) return;
    if (socketRef.current) socketRef.current.close();

    const newSocket = io(serverUrl, SOCKET_OPTIONS);
    socketRef.current = newSocket;
    setSocket(newSocket);

    newSocket.on('connect', () => {
      setIsConnected(true);
      const savedPwd = localStorage.getItem('parentPwd');
      if (savedPwd) newSocket.emit('login', savedPwd);
    });

    newSocket.on('disconnect', () => setIsConnected(false));
    newSocket.on('login_success', () => setIsAuthenticated(true));
    newSocket.on('login_fail', () => {
      setError('Incorrect password');
      localStorage.removeItem('parentPwd');
    });

    newSocket.on('access_pending', () => setAccessStatus('pending'));
    newSocket.on('access_granted', () => setAccessStatus('granted'));
    newSocket.on('access_blocked', () => setAccessStatus('blocked'));
    newSocket.on('screen_frame', (frame) => setScreenSrc(frame));

    return () => { if (newSocket) newSocket.close(); };
  }, [serverUrl]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (socket && password) {
      socket.emit('login', password);
      localStorage.setItem('parentPwd', password);
    }
  };

  const saveUrl = () => {
    let cleanUrl = tempUrl.trim().replace(/\/$/, "");
    if (!cleanUrl.startsWith('http')) cleanUrl = 'http://' + cleanUrl;
    localStorage.setItem('serverUrl', cleanUrl);
    setServerUrl(cleanUrl);
    setIsSettingUrl(false);
    addToast('Server URL Updated', 'success');
  };

  if (isSettingUrl) {
    return (
      <div className="container">
        <div className="card">
          <h2>🌐 Server Config</h2>
          <input type="text" value={tempUrl} onChange={(e) => setTempUrl(e.target.value)} />
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={saveUrl} className="btn-primary" style={{ flex: 1 }}>Save</button>
            <button onClick={() => setIsSettingUrl(false)} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
          </div>
        </div>
      </div>
    );
  }

  // Final render based on auth/access status (Login / Pending / Stream)
  return (
    <div className="container" style={isAuthenticated && accessStatus === 'granted' ? { padding: 0, maxWidth: 'none' } : {}}>
      {/* Shared Header Bar */}
      <div className="header-bar" style={{ padding: '10px 15px', background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <h3 style={{ margin: 0, fontSize: '1rem' }}>📱 Monitor</h3>
          <span style={{ fontSize: '0.65rem', color: laptopStatus.online ? '#22c55e' : '#ef4444' }}>
            {laptopStatus.online ? '🟢 Online' : '🔴 Offline'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button onClick={discoverUrl} className="settings-btn" style={{ background: 'rgba(168, 85, 247, 0.2)', color: '#a855f7' }}>🪄 Sync</button>
          <button onClick={() => setIsSettingUrl(true)} className="settings-btn">⚙️</button>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        {(!isAuthenticated || accessStatus === 'login') && (
          <div className="card">
            <h2>🔐 Parent Access</h2>
            <form onSubmit={handleLogin}>
              <div className="password-wrapper">
                <input type={showPassword ? "text" : "password"} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" className="eye-btn" onClick={() => setShowPassword(!showPassword)}>{showPassword ? '👁️' : '🙈'}</button>
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '10px' }}>Start Viewing</button>
              <button type="button" onClick={discoverUrl} className="btn-secondary" style={{ width: '100%', marginTop: '10px', background: 'rgba(168, 85, 247, 0.1)', color: '#a855f7' }}>🪄 Magic Sync Link</button>
            </form>
            {error && <p className="error-msg">{error}</p>}
            <div style={{ marginTop: '20px', fontSize: '0.75rem', opacity: 0.6 }}>
              Status: {discoveryStatus} | URL: {serverUrl}
            </div>
            <div style={{ marginTop: '15px' }}>
              <a href="/admin" style={{ color: '#a855f7', fontSize: '0.8rem' }}>🛡️ Open Admin Panel</a>
            </div>
          </div>
        )}

        {isAuthenticated && accessStatus === 'pending' && (
          <div className="card">
            <h2>⏳ Approval Pending</h2>
            <div className="loader"></div>
            <p className="subtitle">Please wait for the laptop admin to allow your device.</p>
          </div>
        )}

        {isAuthenticated && accessStatus === 'blocked' && (
          <div className="card">
            <h2>🚫 Access Blocked</h2>
            <p className="subtitle">This device has been blocked from monitoring.</p>
          </div>
        )}

        {isAuthenticated && accessStatus === 'granted' && (
          <div className="screen-container">
            {screenSrc ? (
              <img src={screenSrc} alt="Live Stream" className="screen-img" />
            ) : (
              <div className="placeholder-screen">
                <div className="loader"></div>
                <p>Connecting to stream...</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="toast-container">
        {toasts.map(t => <Toast key={t.id} {...t} onClose={() => removeToast(t.id)} />)}
      </div>
    </div>
  );
}

// 🛡️ Admin Panel Component
function AdminPanel() {
  const [socket, setSocket] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [devices, setDevices] = useState([]);
  const [serverStatus, setServerStatus] = useState({});
  const [error, setError] = useState('');
  const [toasts, setToasts] = useState([]);
  const [discoveryStatus, setDiscoveryStatus] = useState('Idle');
  const [serverUrl, setServerUrl] = useState(INITIAL_URL);

  const addToast = useCallback((message, type) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const discoverUrl = useCallback(async () => {
    setDiscoveryStatus('Searching...');
    try {
      const response = await fetch('your ntfy name/json?poll=1&limit=1');
      const text = await response.text();
      const lines = text.trim().split('\n');
      if (lines.length > 0) {
        const latest = JSON.parse(lines[lines.length - 1]);
        if (latest.message && latest.message.startsWith('https://')) {
          setServerUrl(latest.message.trim());
          setDiscoveryStatus('Synced ✅');
        }
      }
    } catch (e) { setDiscoveryStatus('Failed'); }
  }, []);

  useEffect(() => { discoverUrl(); }, [discoverUrl]);

  useEffect(() => {
    if (!serverUrl) return;
    const newSocket = io(serverUrl, SOCKET_OPTIONS);
    setSocket(newSocket);

    newSocket.on('admin_login_success', () => setIsAuthenticated(true));
    newSocket.on('admin_login_fail', () => setError('Incorrect admin password'));
    newSocket.on('devices_update', (list) => setDevices(list || []));
    newSocket.on('server_status', (status) => setServerStatus(status || {}));

    return () => newSocket.close();
  }, [serverUrl]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (socket) socket.emit('admin_login', password);
  };

  const allowDevice = (id) => { socket?.emit('allow_device', id); addToast('Device Allowed', 'success'); };
  const blockDevice = (id) => { socket?.emit('block_device', id); addToast('Device Blocked', 'error'); };

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h2>🛡️ Admin Panel</h2>
        {!isAuthenticated ? (
          <form onSubmit={handleLogin}>
            <div className="password-wrapper">
              <input type={showPassword ? "text" : "password"} placeholder="Admin Password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="eye-btn" onClick={() => setShowPassword(!showPassword)}>{showPassword ? '👁️' : '🙈'}</button>
            </div>
            <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '10px' }}>Login</button>
            {error && <p className="error-msg">{error}</p>}
          </form>
        ) : (
          <div>
            <div className="status-pill">🕒 Started: {serverStatus.startTime || 'Connecting...'}</div>
            <h3 style={{ margin: '20px 0 10px' }}>Devices ({devices.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {devices.map(device => (
                <div key={device.ip} className={`device-card ${device.online ? 'online' : 'offline'}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
                  <div>
                    <div style={{ fontWeight: 'bold' }}>{device.ip}</div>
                    <div style={{ fontSize: '0.7rem', opacity: 0.6 }}>{device.name}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <span className={`status-badge ${device.status}`}>{device.status}</span>
                    <button className="btn-allow" onClick={() => allowDevice(device.id)}>{device.status === 'allowed' ? 'Reset' : 'Allow'}</button>
                    <button className="btn-block" onClick={() => blockDevice(device.id)}>Block</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="toast-container">
        {toasts.map(t => <Toast key={t.id} {...t} onClose={() => removeToast(t.id)} />)}
      </div>
    </div>
  );
}

export default App;
