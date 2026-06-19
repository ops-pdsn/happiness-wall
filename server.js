// server.js — the small backend that runs everything.
// Pages:  /  (phone upload)   /screen (the wall)   /admin (you approve photos)

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ===== Setting you can change =====
const MAX_PHOTOS = 10; // how many photos stay on the wall (oldest drops off)
// ==================================

const UPLOAD_DIR = path.join(__dirname, 'uploads');
const DATA_FILE = path.join(__dirname, 'data.json');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

let state = { items: {}, wallOrder: [] };
try {
  const loaded = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  if (loaded && typeof loaded === 'object' && loaded.items && loaded.wallOrder) state = loaded;
  else console.log('data.json was in an old format — starting fresh.');
} catch (e) { }
const save = () => fs.writeFileSync(DATA_FILE, JSON.stringify(state));

app.use(express.json({ limit: '8mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/screen', (req, res) => res.sendFile(path.join(__dirname, 'public', 'screen.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));

// ---- Live push (Server-Sent Events): keeps admin & screen instantly up to date ----
let clients = [];
app.get('/api/events', (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive' });
  res.flushHeaders();
  res.write('retry: 3000\n\n');
  clients.push(res);
  req.on('close', () => { clients = clients.filter(c => c !== res); });
});
function push(type) {
  clients.forEach(c => { try { c.write(`data: ${JSON.stringify({ type })}\n\n`); } catch (e) { } });
}
// heartbeat so the connection isn't dropped by hosts/proxies
setInterval(() => clients.forEach(c => { try { c.write(': ping\n\n'); } catch (e) { } }), 20000);

// ---- Phone uploads a finished photo ----
app.post('/api/upload', (req, res) => {
  const { image } = req.body || {};
  if (!image || !image.startsWith('data:image')) return res.status(400).json({ error: 'No image' });
  const id = Date.now() + '-' + Math.floor(Math.random() * 1000);
  const filename = id + '.jpg';
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), Buffer.from(image.split(',')[1], 'base64'));
  state.items[id] = { filename, status: 'pending', at: Date.now() };
  save();
  push('new');           // <-- tells the admin page right away
  res.json({ ok: true, id });
});

// ---- Phone checks if its photo was approved/rejected ----
app.get('/api/status/:id', (req, res) => {
  const item = state.items[req.params.id];
  if (!item) return res.status(404).json({ status: 'unknown' });
  res.json({ status: item.status });
});

// ---- Admin reads the waiting list ----
app.get('/api/pending', (req, res) => {
  const list = Object.entries(state.items)
    .filter(([id, it]) => it.status === 'pending')
    .map(([id, it]) => ({ id, filename: it.filename, at: it.at }));
  res.json(list);
});

// ---- Approve -> onto the wall (newest kept, oldest removed past the limit) ----
app.post('/api/approve', (req, res) => {
  const id = (req.body || {}).id;
  const item = state.items[id];
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.status = 'approved';
  state.wallOrder.push(id);
  while (state.wallOrder.length > MAX_PHOTOS) {
    const oldId = state.wallOrder.shift();
    const old = state.items[oldId];
    if (old) fs.unlink(path.join(UPLOAD_DIR, old.filename), () => { });
    delete state.items[oldId];
  }
  save();
  push('update');
  res.json({ ok: true });
});

// ---- Reject -> removed, phone is told to ask for a re-upload ----
app.post('/api/reject', (req, res) => {
  const id = (req.body || {}).id;
  const item = state.items[id];
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.status = 'rejected';
  fs.unlink(path.join(UPLOAD_DIR, item.filename), () => { });
  save();
  push('update');
  res.json({ ok: true });
});

// ---- Current wall photos ----
app.get('/api/wall', (req, res) => {
  const list = state.wallOrder
    .map(id => ({ id, filename: state.items[id] && state.items[id].filename }))
    .filter(p => p.filename);
  res.json(list);
});

app.listen(PORT, () => console.log(`Photo Wall running on http://localhost:${PORT}`));