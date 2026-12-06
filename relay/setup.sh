#!/usr/bin/env bash
# Run on the Ubuntu VM:  bash setup.sh
set -e
IP=$(curl -s -4 https://ifconfig.me)
HOST="$(echo $IP | tr . -).sslip.io"
SECRET=$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 32)

sudo apt-get update -y
sudo apt-get install -y curl debian-keyring debian-archive-keyring apt-transport-https gnupg
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
sudo apt-get update -y
sudo apt-get install -y caddy

sudo mkdir -p /opt/relay
sudo tee /opt/relay/relay.js >/dev/null <<'EOF'
const http = require("http");
const SECRET = process.env.RELAY_SECRET;
const BASE = "https://www.adminshops.com/api/v1";
http.createServer(async (req, res) => {
  try {
    if (!SECRET || req.headers["x-relay-secret"] !== SECRET) { res.writeHead(401); return res.end("no"); }
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    const path = req.url.replace(/^\/relay/, "");
    if (!/^\/[a-z0-9_\/?=&.%-]*$/i.test(path)) { res.writeHead(400); return res.end("bad"); }
    const r = await fetch(BASE + path, {
      method: req.method,
      headers: { Authorization: req.headers.authorization || "", "Content-Type": "application/json", Accept: "application/json", "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36" },
      body: ["GET", "HEAD"].includes(req.method) ? undefined : body,
      signal: AbortSignal.timeout(25000),
    });
    const t = await r.text();
    res.writeHead(r.status, { "Content-Type": r.headers.get("content-type") || "application/json" });
    res.end(t);
  } catch (e) { res.writeHead(502); res.end(JSON.stringify({ ok: false, error: "relay error" })); }
}).listen(8787, "127.0.0.1");
EOF

sudo tee /etc/systemd/system/relay.service >/dev/null <<EOF
[Unit]
Description=Seller relay
After=network.target
[Service]
Environment=RELAY_SECRET=$SECRET
ExecStart=/usr/bin/node /opt/relay/relay.js
Restart=always
[Install]
WantedBy=multi-user.target
EOF

sudo tee /etc/caddy/Caddyfile >/dev/null <<EOF
$HOST {
  reverse_proxy 127.0.0.1:8787
}
EOF

# Oracle Ubuntu images block web ports in the VM firewall
sudo iptables -I INPUT 1 -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 1 -p tcp --dport 443 -j ACCEPT
sudo apt-get install -y iptables-persistent >/dev/null 2>&1 || true
sudo netfilter-persistent save >/dev/null 2>&1 || true

sudo systemctl daemon-reload
sudo systemctl enable --now relay
sudo systemctl restart caddy

echo
echo "=============== DONE ==============="
echo "Server IP (allow this on the seller's page): $IP"
echo "TAHIR_RELAY_URL    = https://$HOST"
echo "TAHIR_RELAY_SECRET = $SECRET"
echo "====================================="
