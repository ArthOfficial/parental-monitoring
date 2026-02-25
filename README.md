<p align="center">
  <img src="https://img.shields.io/badge/🖥️_Parental_Monitor-Pro_Edition-6366f1?style=for-the-badge&labelColor=0f0f0f" alt="Parental Monitor" />
</p>

<p align="center">
  <b>A powerful, silent, local-first parental screen monitoring system with auto-tunnel for remote access.</b>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Socket.IO-4.7-010101?style=flat-square&logo=socket.io&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Capacitor-8-119EFF?style=flat-square&logo=capacitor&logoColor=white" />
  <img src="https://img.shields.io/badge/Cloudflare_Tunnel-Free-F38020?style=flat-square&logo=cloudflare&logoColor=white" />
</p>

<p align="center">
  <img src="https://img.shields.io/github/stars/ArthOfficial/parental-monitor?style=social" />
  <img src="https://img.shields.io/github/forks/ArthOfficial/parental-monitor?style=social" />
  <img src="https://img.shields.io/github/watchers/ArthOfficial/parental-monitor?style=social" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" />
  <img src="https://img.shields.io/badge/PRs-Welcome-brightgreen?style=flat-square" />
</p>

---

## 📖 What Is This?

**Parental Monitor** is a self-hosted screen monitoring application that lets parents or guardians watch a computer's screen in real-time — from **any device on the local network** or **remotely over the internet** using a free Cloudflare tunnel.

It runs **silently in the background** on Windows startup, captures the screen at ~15 FPS, and streams it via WebSocket to any connected device — phone, tablet, or another computer.

### 🔑 Key Highlights

| Feature | Description |
|---|---|
| 🖥️ **Live Screen Stream** | Real-time screen capture at ~15 FPS via Socket.IO |
| 🌍 **Remote Access** | Free Cloudflare Tunnel creates a temporary public URL (no port forwarding needed!) |
| 🔄 **Auto URL Sync** | Uses [ntfy.sh](https://ntfy.sh) to auto-broadcast the latest tunnel URL to all clients |
| 🤫 **Silent Startup** | Runs invisibly on Windows boot via VBS scripts — no console window |
| 🛡️ **Admin Panel** | Approve/block devices from a dedicated admin dashboard at `/admin` |
| 🔐 **Password Protected** | Separate passwords for viewers and admins |
| 📱 **Mobile App Ready** | Built with Capacitor — can be compiled as an Android APK |
| 📲 **APK Auto-Connect** | Compiled Android app **automatically syncs** the latest Cloudflare URL via Magic Sync — just open the app from anywhere (mobile data, different WiFi) and it connects to the screen instantly, no manual URL needed! |
| ♻️ **Auto-Reconnect** | Server auto-restarts the tunnel if it drops; clients reconnect automatically |

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────┐
│                    WINDOWS PC (Server)                   │
│                                                          │
│  ┌─────────────┐    ┌─────────────────┐                  │
│  │ VBS Script  │───▶│  Node.js Server │                  │
│  │ (Silent     │    │  (Express +     │                  │
│  │  Startup)   │    │   Socket.IO)    │                  │
│  └─────────────┘    └────────┬────────┘                  │
│                              │                           │
│            ┌─────────────────┼─────────────────┐         │
│            ▼                 ▼                 ▼         │
│    ┌──────────────┐ ┌──────────────┐ ┌──────────────┐    │
│    │   Screen     │ │  Cloudflare  │ │   ntfy.sh    │    │
│    │   Capture    │ │   Tunnel     │ │  URL Notify  │    │
│    │  (15 FPS)    │ │  (Free URL)  │ │  (Auto Sync) │    │
│    └──────────────┘ └──────────────┘ └──────────────┘    │
│                              │                           │
└──────────────────────────────┼───────────────────────────┘
                               │
            ┌──────────────────┼──────────────────┐
            ▼                  ▼                  ▼
    ┌───────────────┐ ┌───────────────┐ ┌───────────────┐
    │ 📱 Phone      │ │ 💻 Laptop     │ │ 📱 Tablet     │
    │ (Viewer)      │ │ (Admin)       │ │ (Viewer)      │
    │ Same WiFi or  │ │ /admin panel  │ │ Via Cloudflare│
    │ Cloudflare    │ │               │ │ URL anywhere  │
    └───────────────┘ └───────────────┘ └───────────────┘
```

---

## ⚡ How It Works

### 1️⃣ Silent Background Startup
When Windows boots, a `.vbs` script in the **Startup folder** launches the Node.js server **completely hidden** — no console window, no taskbar icon, nothing visible.

### 2️⃣ Screen Streaming
The server captures the desktop screen as JPEG images at ~15 frames per second using `screenshot-desktop` and streams them to all approved clients over **Socket.IO WebSocket**.

### 3️⃣ Local Network Access
Any device on the **same WiFi network** can access the monitor by navigating to `http://<your-local-ip>:3000` in a browser.

### 4️⃣ Remote Access via Cloudflare Tunnel
The server automatically starts a **free Cloudflare Tunnel** (`npx cloudflared`) which gives you a temporary `https://xxxxx.trycloudflare.com` URL. This URL works from **anywhere** — even on mobile data!

### 5️⃣ Auto URL Sync via ntfy.sh
Since the free Cloudflare tunnel URL changes every ~1 hour, the server **automatically publishes** the new URL to your private [ntfy.sh](https://ntfy.sh) topic. The client app **auto-discovers** the latest URL with the 🪄 **Magic Sync** button.

### 6️⃣ Device Approval System
New devices start with **"pending"** status. The admin must go to `/admin`, log in, and **Allow** or **Block** each device before it can see the stream.

---

## 📋 Prerequisites

Before setting up, make sure you have these installed on the **target Windows PC**:

| Requirement | Download | Purpose |
|---|---|---|
| **Node.js 18+** | [nodejs.org](https://nodejs.org/) | Runs the server |
| **npm** | Comes with Node.js | Package manager |
| **Git** _(optional)_ | [git-scm.com](https://git-scm.com/) | Clone the repo |

> [!NOTE]
> Cloudflare Tunnel (`cloudflared`) is installed **automatically** via `npx` — no manual download needed.

---

## 🚀 Installation & Setup

### Step 1 — Clone the Repository

```bash
git clone https://github.com/ArthOfficial/parental-monitor.git
cd parental-monitor
```

### Step 2 — Install Server Dependencies

```bash
cd server
npm install
```

### Step 3 — Install Client Dependencies & Build

```bash
cd ../client
npm install
npm run build
```

> [!IMPORTANT]
> You **must** build the client before the server can serve it. The server serves from `client/dist/`.

### Step 4 — Configure Passwords & ntfy Topic

Open `server/index.js` and edit these lines:

```javascript
const PASSWORD = "User123";          // 👈 Change this! (Viewer password)
const ADMIN_PASSWORD = "admin123";   // 👈 Change this! (Admin password)
```

Open `server/index.js` (line ~228) and `client/src/App.jsx` (lines ~80 and ~299) to set your private **ntfy.sh topic name**:

```javascript
// server/index.js
const topic = `your_private_ntfy_topic`;

// client/src/App.jsx (TWO places — ParentViewer and AdminPanel)
const response = await fetch('https://ntfy.sh/your_private_ntfy_topic/json?poll=1&limit=1');
```

> [!TIP]
> Choose a **unique, hard-to-guess** ntfy topic name (e.g., `pm_myhouse_x7k9z`). Anyone who knows your topic can see your tunnel URLs.

### Step 5 — Test It Manually

```bash
cd server
npm start
```

You should see:
```
🚀 Parental Monitor Server (PRO EDITION)
   Started: Feb 25, 2026, 3:00 PM
   Local: http://localhost:3000
   Admin: http://localhost:3000/admin
🔗 Starting Cloudflare Tunnel (Unlimited Bandwidth)...
🌍 YOUR NEW FREE UNLIMITED URL: https://xxxxx.trycloudflare.com
```

### Step 6 — Enable Silent Auto-Startup

The server **automatically** creates a `.vbs` launcher in your Windows Startup folder when it runs. But you can also set it up manually:

1. Press `Win + R` → type `shell:startup` → press **Enter**
2. Copy `server/run_background.vbs` to this Startup folder
3. ✅ That's it! The server will start **silently** every time Windows boots

> [!NOTE]
> The VBS script runs `node index.js` with **window style 0** (completely hidden). No console window will appear.

Alternatively, you can create a shortcut VBS file in the Startup folder:

```vbscript
Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "C:\path\to\parental-monitor\server"
WshShell.Run "run_background.vbs", 0, false
```

> ⚠️ **Change the path** to wherever you placed the project on the PC.

---

## 📱 Usage

### 👨‍👩‍👧 For Parents (Viewers)

1. Open a browser on your **phone/tablet**
2. Go to `http://<laptop-ip>:3000` (same WiFi) or the Cloudflare URL
3. Enter the **viewer password** (default: `User123`)
4. Wait for admin approval ⏳
5. Once approved → **live screen stream** begins! 🎉

### 🛡️ For Admins (On the target PC)

1. Open `http://localhost:3000/admin` or `http://<laptop-ip>:3000/admin`
2. Enter the **admin password** (default: `admin123`)
3. You'll see all connected & saved devices
4. Click **Allow** ✅ or **Block** 🚫 for each device
5. Allowed devices can view the stream immediately

### 🪄 Magic Sync (Auto URL Discovery)

When the Cloudflare tunnel URL changes:
1. The server publishes the new URL to your **ntfy.sh topic**
2. On the client app, tap 🪄 **Sync** button
3. The app auto-fetches the latest URL and reconnects!

---

## 📱 Building the Android APK

The client is built with **Capacitor**, so you can compile it as a native Android app:

```bash
cd client
npm run build
npx cap sync android
npx cap open android
```

This opens **Android Studio** where you can build and install the APK on your phone.

---

## 📁 Project Structure

```
parental-monitor/
├── 📂 client/                    # React Frontend (Vite + Capacitor)
│   ├── 📂 src/
│   │   ├── App.jsx               # Main app (ParentViewer + AdminPanel)
│   │   ├── App.css               # Styles (dark theme, glassmorphism)
│   │   ├── ParentApp.jsx         # Standalone parent viewer
│   │   ├── LaptopApp.jsx         # Standalone laptop view
│   │   └── main.jsx              # Entry point
│   ├── 📂 android/               # Capacitor Android project
│   ├── capacitor.config.json     # Capacitor config
│   ├── vite.config.js            # Vite config
│   └── package.json
│
├── 📂 server/                    # Node.js Backend
│   ├── index.js                  # 🔥 Main server (Express + Socket.IO + Tunnel)
│   ├── capture.js                # Screen capture module
│   ├── startup.js                # Auto-startup installer
│   ├── settings.json             # Saved device data (auto-generated)
│   ├── run_background.vbs        # Silent launcher script
│   ├── silent_launcher.vbs       # Alternative silent launcher
│   ├── start_background.bat      # Manual start script
│   └── package.json
│
└── README.md                     # You are here! 📖
```

---

## ⚙️ Configuration Reference

| Setting | File | Line | Default | Description |
|---|---|---|---|---|
| `PASSWORD` | `server/index.js` | 19 | `User123` | Password for viewers |
| `ADMIN_PASSWORD` | `server/index.js` | 20 | `admin123` | Password for admin panel |
| `PORT` | `server/index.js` | 18 | `3000` | Server port |
| `ntfy topic` | `server/index.js` | ~228 | — | Your private ntfy.sh notification channel |
| `ntfy topic` | `client/src/App.jsx` | ~80, ~299 | — | Must match the server topic |
| Frame Rate | `server/index.js` | 88 | `15` FPS | `1000 / 15` — adjust the divisor |

---

## 🔐 Default Credentials

| Role | Password | Access URL |
|---|---|---|
| 👀 **Viewer** (Parent) | `User123` | `http://<ip>:3000` |
| 🛡️ **Admin** (PC Owner) | `admin123` | `http://<ip>:3000/admin` |

> [!WARNING]
> **Change these passwords** in `server/index.js` before deploying! The defaults are for demo purposes only.

---

## 🛠️ Tech Stack

<p align="center">
  <img src="https://skillicons.dev/icons?i=nodejs,express,react,vite,js,html,css" />
</p>

| Technology | Role |
|---|---|
| **Node.js** + **Express** | HTTP server & static file serving |
| **Socket.IO** | Real-time bidirectional screen streaming |
| **React 19** | Frontend UI (ParentViewer + AdminPanel) |
| **Vite 7** | Build tool & dev server |
| **Capacitor 8** | Android APK packaging |
| **screenshot-desktop** | Native screen capture |
| **sharp** | Image processing & compression |
| **Cloudflare Tunnel** | Free temporary public HTTPS URL |
| **ntfy.sh** | Push notification for auto URL sync |

---

## 🔧 Troubleshooting

<details>
<summary><b>❌ Cloudflare Tunnel not starting?</b></summary>

Make sure `npx` can download packages. If you're behind a firewall:
```bash
npm install -g cloudflared
```
Then the server will use the globally installed version.
</details>

<details>
<summary><b>❌ Screen capture fails?</b></summary>

`screenshot-desktop` requires a desktop session. If the PC is locked or logged out, screen capture won't work. Make sure the user is logged in (even if the screen is on the lock screen).
</details>

<details>
<summary><b>❌ Can't connect from phone?</b></summary>

1. Make sure phone and PC are on the **same WiFi**
2. Check Windows Firewall — allow Node.js through
3. Find your PC's IP: run `ipconfig` in CMD and look for `IPv4 Address`
4. Try `http://<that-ip>:3000` on your phone
</details>

<details>
<summary><b>❌ Magic Sync not finding the URL?</b></summary>

1. Make sure the `ntfy topic` in `server/index.js` matches the one in `client/src/App.jsx`
2. Test manually: visit `https://ntfy.sh/your_topic_name` in a browser
3. The server must be running and the tunnel must be active
</details>

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to fork and submit a PR.

1. 🍴 **Fork** the repo
2. 🌿 Create a **branch** (`git checkout -b feature/amazing-feature`)
3. 💾 **Commit** changes (`git commit -m 'Add amazing feature'`)
4. 🚀 **Push** to the branch (`git push origin feature/amazing-feature`)
5. 📬 Open a **Pull Request**

---

## 📜 License

This project is licensed under the **MIT License** — feel free to use, modify, and distribute.

---

## ⚠️ Disclaimer

> This tool is intended for **legitimate parental monitoring** of your own devices and minor children's activity. **Do not use this software to monitor anyone without their knowledge and consent where required by law.** The developer is not responsible for any misuse.

---

<p align="center">
  <img src="https://img.shields.io/badge/Made_with_❤️_by-Narco-6366f1?style=for-the-badge&labelColor=0f0f0f" />
</p>

<p align="center">
  <sub>⭐ Star this repo if you found it useful! ⭐</sub>
</p>
