const ngrok = require('ngrok');
(async function () {
    try {
        const url = await ngrok.connect({
            addr: 3000,
            authtoken: "your_ngrok_auth_token"
        });
        console.log("URL:", url);
        process.exit(0);
    } catch (err) {
        console.error("ERROR:", err);
        process.exit(1);
    }
})();
