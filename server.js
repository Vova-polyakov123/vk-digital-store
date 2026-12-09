import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import storeHandler from './api/store.js';
import payHandler from './api/create-payment.js';
import callbackHandler from './api/vk-pay-callback.js';
import downloadHandler from './api/download.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '10mb' }));

app.all('/api/store', (req, res) => storeHandler(req, res));
app.all('/api/create-payment', (req, res) => payHandler(req, res));
app.all('/api/vk-pay-callback', (req, res) => callbackHandler(req, res));
app.all('/api/download', (req, res) => downloadHandler(req, res));

app.use(express.static(path.join(__dirname, 'dist')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'dist', 'index.html')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
