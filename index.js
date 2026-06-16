const express = require("express");
const os = require("os");
const cors = require("cors");

const app = express();
app.use(cors());
const PORT = process.env.PORT || 3000;

// ----- Simple token auth -----
// Create a static token (you can rotate it later). In prod you would store it safely.
const ACCESS_TOKEN = "iXqhz8adL7CvIKGcGh4InHwDGlGmqvBE"; // placeholder will be replaced

function authMiddleware(req, res, next) {
  const auth = req.headers["authorization"];
  if (!auth || !auth.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing token" });
  }
  const token = auth.split(" ")[1];
  if (token !== ACCESS_TOKEN) {
    return res.status(403).json({ error: "Invalid token" });
  }
  next();
}

app.use(authMiddleware);

function fmtBytes(bytes) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  while (bytes >= 1024 && i < units.length - 1) {
    bytes /= 1024;
    i++;
  }
  return `${bytes.toFixed(2)} ${units[i]}`;
}

app.get("/api/system-info", (req, res) => {
  // CPU usage – sample over 1 second
  const cpus = os.cpus();
  const idle0 = cpus.reduce((sum, c) => sum + c.times.idle, 0);
  const total0 = cpus.reduce((sum, c) => sum + c.times.user + c.times.nice + c.times.sys + c.times.irq + c.times.idle, 0);
  setTimeout(() => {
    const cpus2 = os.cpus();
    const idle1 = cpus2.reduce((sum, c) => sum + c.times.idle, 0);
    const total1 = cpus2.reduce((sum, c) => sum + c.times.user + c.times.nice + c.times.sys + c.times.irq + c.times.idle, 0);
    const idleDiff = idle1 - idle0;
    const totalDiff = total1 - total0;
    const cpuPercent = 100 - (idleDiff / totalDiff) * 100;

    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const memPercent = (usedMem / totalMem) * 100;

    const uptimeSec = os.uptime();
    const uptime = `${Math.floor(uptimeSec / 86400)}d ${Math.floor((uptimeSec % 86400) / 3600)}h ${Math.floor((uptimeSec % 3600) / 60)}m`;

    const ipAddress = Object.values(os.networkInterfaces())
      .flat()
      .filter((iface) => iface.family === "IPv4" && !iface.internal)
      .map((iface) => iface.address)[0];

    const data = {
      cpu: {
        percent: Number(cpuPercent.toFixed(2)),
        cores: cpus.length,
      },
      ram: {
        total: fmtBytes(totalMem),
        used: fmtBytes(usedMem),
        free: fmtBytes(freeMem),
        percent: Number(memPercent.toFixed(2)),
      },
      uptime,
      ip_address: ipAddress,
      os: {
        platform: os.platform(),
        release: os.release(),
        type: os.type(),
      },
    };
    res.json(data);
  }, 1000); // 1‑second sample
});

app.get("/healthz", (_, res) => res.send("OK"));

app.listen(PORT, () => console.log(`Server‑info API listening on http://0.0.0.0:${PORT}`));
