const screenshot = require('screenshot-desktop');

async function captureScreen() {
    try {
        const img = await screenshot({ format: 'jpg' });
        return img;
    } catch (err) {
        console.error("Screen capture failed:", err);
        return null;
    }
}

module.exports = { captureScreen };
