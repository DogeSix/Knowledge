const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const PORT = Number(process.env.PORT) || 8688;
const ROOT = __dirname;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav"
};

function getLanIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

const server = http.createServer((req, res) => {
  const cleanUrl = decodeURIComponent((req.url || "/").split("?")[0]);
  const relPath = cleanUrl === "/" ? "/index.html" : cleanUrl;
  const filePath = path.join(ROOT, path.normalize(relPath).replace(/^(\.\.[\/\\])+/, ""));

  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("404 Not Found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Cache-Control": "no-cache"
    });
    res.end(data);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  const ips = getLanIPs();
  console.log("==============================================================");
  console.log("  ⚔️ 知識勇者：國小英文數學國語闖關 (iPad Mini 版) 已啟動！");
  console.log("==============================================================");
  console.log(`  💻 電腦本機遊玩網址 : http://localhost:${PORT}`);
  if (ips.length) {
    ips.forEach((ip) => {
      console.log(`  📱 iPad Mini 連線網址: http://${ip}:${PORT}`);
    });
    console.log("--------------------------------------------------------------");
    console.log("  👉 請將 iPad Mini 連上同一個 Wi-Fi，打開 Safari 輸入上方網址！");
    console.log("  👉 點擊 Safari「分享 → 加入主畫面」即可變身全螢幕離線 App！");
  }
  console.log("==============================================================");
});
