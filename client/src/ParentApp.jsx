import { useState, useEffect } from 'react';
import io from 'socket.io-client';

const SOCKET_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3000'
    : `http://${window.location.hostname}:3000`;

function ParentApp() {
    const [socket, setSocket] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [password, setPassword] = useState('');
    const [screenSrc, setScreenSrc] = useState(null);
    const [status, setStatus] = useState({ active: false });
    const [error, setError] = useState('');
    const [lastUpdate, setLastUpdate] = useState(null);

    useEffect(() => {
        const newSocket = io(SOCKET_URL);
        setSocket(newSocket);

        newSocket.on('connect', () => {
            setIsConnected(true);
            // Auto-login if saved
            const savedPwd = localStorage.getItem('parentPwd');
            if (savedPwd) {
                newSocket.emit('login', savedPwd);
            }
        });

        newSocket.on('disconnect', () => {
            setIsConnected(false);
        });

        newSocket.on('login_success', () => {
            setIsAuthenticated(true);
            setError('');
        });

        newSocket.on('login_fail', () => {
            setError('Incorrect password. Please try again.');
            localStorage.removeItem('parentPwd');
        });

        newSocket.on('screen_frame', (frame) => {
            setScreenSrc(frame);
            setLastUpdate(new Date().toLocaleTimeString());
        });

        newSocket.on('status_update', (newStatus) => {
            setStatus(prev => ({ ...prev, ...newStatus }));
        });

        newSocket.on('streamer_disconnected', () => {
            setStatus({ active: false });
            setScreenSrc(null);
        });

        return () => newSocket.close();
    }, []);

    const handleLogin = (e) => {
        e.preventDefault();
        if (socket && password) {
            socket.emit('login', password);
            localStorage.setItem('parentPwd', password);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('parentPwd');
        setIsAuthenticated(false);
        setPassword('');
        setScreenSrc(null);
    };

    if (isAuthenticated) {
        return (
            <div style={{ minHeight: '100vh', background: 'linear-gradient(180deg, #0f0f0f 0%, #1a1a2e 100%)' }}>
                <div className="header-bar">
                    <h3>📱 Parent Monitor</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div className={`status-pill ${status.active ? 'active' : 'inactive'}`} style={{ margin: 0 }}>
                            <span className={`pulse-dot ${status.active ? 'green' : 'red'}`}></span>
                            {status.active ? 'Live' : 'Offline'}
                        </div>
                        <button className="btn-secondary" onClick={handleLogout} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
                            Logout
                        </button>
                    </div>
                </div>

                <div className="screen-container">
                    {screenSrc ? (
                        <>
                            <img src={screenSrc} alt="Live Screen" className="screen-img" />
                            <div style={{ marginTop: '12px', display: 'flex', gap: '16px', alignItems: 'center' }}>
                                <div className="connection-badge">
                                    <span className="pulse-dot green" style={{ width: '6px', height: '6px' }}></span>
                                    Live Stream
                                </div>
                                {lastUpdate && (
                                    <span style={{ fontSize: '0.75rem', color: '#a0a0a0' }}>
                                        Last frame: {lastUpdate}
                                    </span>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="placeholder-screen">
                            <div className="icon">📺</div>
                            <p>{status.active ? 'Waiting for stream...' : 'Laptop is not sharing screen'}</p>
                            <p style={{ fontSize: '0.8rem', marginTop: '8px' }}>
                                Make sure the laptop app is running and sharing is enabled
                            </p>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="container">
            <div className="card">
                <h2>🔐 Parent Access</h2>
                <p className="subtitle">Enter password to view the screen</p>

                <form onSubmit={handleLogin}>
                    <input
                        type="password"
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoFocus
                    />
                    <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '8px' }}>
                        Unlock View
                    </button>
                </form>

                {error && <p className="error-msg">{error}</p>}

                <div className={`connection-badge ${isConnected ? '' : 'disconnected'}`} style={{ marginTop: '20px' }}>
                    <span className={`pulse-dot ${isConnected ? 'green' : 'red'}`} style={{ width: '6px', height: '6px' }}></span>
                    {isConnected ? 'Connected to server' : 'Connecting...'}
                </div>

                <p className="info-text">
                    Your login will be remembered on this device
                </p>
            </div>
        </div>
    );
}

export default ParentApp;
