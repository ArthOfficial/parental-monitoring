import { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';

const SOCKET_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3000'
    : `http://${window.location.hostname}:3000`;

function LaptopApp() {
    const [socket, setSocket] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isSharing, setIsSharing] = useState(false);
    const [startedAt, setStartedAt] = useState(null);
    const [viewerCount, setViewerCount] = useState(0);
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const intervalRef = useRef(null);

    useEffect(() => {
        const newSocket = io(SOCKET_URL);
        setSocket(newSocket);

        newSocket.on('connect', () => {
            setIsConnected(true);
            newSocket.emit('register_streamer');
        });

        newSocket.on('disconnect', () => {
            setIsConnected(false);
        });

        // Set fresh start time on app load
        const now = new Date().toLocaleString('en-US', {
            dateStyle: 'medium',
            timeStyle: 'short'
        });
        setStartedAt(now);
        localStorage.setItem('laptopStartedAt', now);

        // Request notification permission
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }

        newSocket.on('viewer_join', () => {
            setViewerCount(prev => prev + 1);
            if (Notification.permission === 'granted') {
                new Notification("🔔 Monitoring Started", {
                    body: "A parent has started watching the screen",
                    icon: '/pwa-192x192.png'
                });
            }
        });

        newSocket.on('viewer_leave', () => {
            setViewerCount(prev => Math.max(0, prev - 1));
            if (Notification.permission === 'granted') {
                new Notification("🔔 Monitoring Stopped", {
                    body: "Parent disconnected",
                    icon: '/pwa-192x192.png'
                });
            }
        });

        return () => {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
            if (intervalRef.current) clearInterval(intervalRef.current);
            newSocket.close();
        };
    }, []);

    const startSharing = async () => {
        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: { cursor: "always", frameRate: { ideal: 15, max: 20 } },
                audio: false
            });

            videoRef.current.srcObject = stream;
            streamRef.current = stream;
            setIsSharing(true);
            if (socket) socket.emit('monitoring_started');

            stream.getVideoTracks()[0].onended = () => {
                stopSharing();
            };

            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');
            const video = videoRef.current;

            intervalRef.current = setInterval(() => {
                if (video.readyState === video.HAVE_ENOUGH_DATA && socket) {
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;
                    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                    const frame = canvas.toDataURL('image/jpeg', 0.6);
                    socket.emit('stream_frame', frame);
                }
            }, 1000 / 15);

        } catch (err) {
            console.error("Screen share error:", err);
        }
    };

    const stopSharing = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (intervalRef.current) clearInterval(intervalRef.current);
        setIsSharing(false);
        if (socket) socket.emit('monitoring_stopped');
    };

    return (
        <div className="container">
            <div className="card">
                <h2>💻 Laptop Monitor</h2>
                <p className="subtitle">Share your screen with parents</p>

                <div className="time-display">
                    <span className="icon">🕒</span>
                    <span>Started: {startedAt}</span>
                </div>

                <div className={`status-pill ${isSharing ? 'active' : 'inactive'}`}>
                    <span className={`pulse-dot ${isSharing ? 'green' : 'red'}`}></span>
                    {isSharing ? 'Screen Sharing Active' : 'Not Sharing'}
                </div>

                {viewerCount > 0 && (
                    <div className="status-pill active" style={{ marginLeft: '8px' }}>
                        👁️ {viewerCount} viewer{viewerCount > 1 ? 's' : ''} connected
                    </div>
                )}

                <div style={{ marginTop: '24px' }}>
                    {!isSharing ? (
                        <button className="btn-primary" onClick={startSharing} style={{ width: '100%' }}>
                            ▶️ Start Monitoring
                        </button>
                    ) : (
                        <button className="btn-danger" onClick={stopSharing} style={{ width: '100%' }}>
                            ⏹️ Stop Monitoring
                        </button>
                    )}
                </div>

                <div className={`connection-badge ${isConnected ? '' : 'disconnected'}`} style={{ marginTop: '16px' }}>
                    <span className={`pulse-dot ${isConnected ? 'green' : 'red'}`} style={{ width: '6px', height: '6px' }}></span>
                    {isConnected ? 'Server Connected' : 'Disconnected'}
                </div>

                <p className="info-text">
                    Keep this tab open to maintain the connection. You'll be notified when parents start viewing.
                </p>
            </div>

            <video ref={videoRef} autoPlay playsInline muted style={{ display: 'none' }} />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
        </div>
    );
}

export default LaptopApp;
