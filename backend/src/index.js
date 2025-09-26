require('dotenv').config();
const express = require('express');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();
const app = express();
app.use(express.json());
app.use(cors());

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

const uploadDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ dest: uploadDir });

// --- auth middleware ---
function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Missing token' });
  const token = auth.slice('Bearer '.length);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

/* ---------- AUTH ROUTES ---------- */
app.post('/auth/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });
    const existing = await prisma.user.findUnique({ where: { email }});
    if (existing) return res.status(400).json({ error: 'User already exists' });
    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({ data: { email, password: hashed, name }});
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });
    const user = await prisma.user.findUnique({ where: { email }});
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

/* ---------- PROJECTS ---------- */
app.post('/projects', authMiddleware, async (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Project name required' });
  try {
    const project = await prisma.project.create({
      data: { name, description, ownerId: req.user.id }
    });
    res.json(project);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/projects', authMiddleware, async (req, res) => {
  const projects = await prisma.project.findMany({
    where: { ownerId: req.user.id },
    include: { prompts: true, files: true }
  });
  res.json(projects);
});

app.get('/projects/:id', authMiddleware, async (req, res) => {
  const id = parseInt(req.params.id);
  const project = await prisma.project.findUnique({ where: { id }, include: { prompts: true, files: true }});
  if (!project || project.ownerId !== req.user.id) return res.status(404).json({ error: 'Not found' });
  res.json(project);
});

/* ---------- PROMPTS ---------- */
app.post('/projects/:id/prompts', authMiddleware, async (req, res) => {
  const pId = parseInt(req.params.id);
  const { title, content } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'title and content required' });
  const project = await prisma.project.findUnique({ where: { id: pId }});
  if (!project || project.ownerId !== req.user.id) return res.status(404).json({ error: 'Project not found' });
  const prompt = await prisma.prompt.create({ data: { title, content, projectId: pId }});
  res.json(prompt);
});

app.get('/projects/:id/prompts', authMiddleware, async (req, res) => {
  const pId = parseInt(req.params.id);
  const prompts = await prisma.prompt.findMany({ where: { projectId: pId }});
  res.json(prompts);
});

/* ---------- FILE UPLOAD ---------- */
app.post('/projects/:id/files', authMiddleware, upload.single('file'), async (req, res) => {
  const pId = parseInt(req.params.id);
  const project = await prisma.project.findUnique({ where: { id: pId }});
  if (!project || project.ownerId !== req.user.id) return res.status(404).json({ error: 'Project not found' });

  const file = req.file;
  if (!file) return res.status(400).json({ error: 'file required' });

  const meta = await prisma.fileMeta.create({
    data: { filename: file.originalname, size: file.size, projectId: pId }
  });

  if (process.env.OPENAI_API_KEY) {
    try {
      const FormData = require('form-data');
      const form = new FormData();
      form.append('file', fs.createReadStream(file.path), { filename: file.originalname });
      const response = await axios.post('https://api.openai.com/v1/files', form, {
        headers: {
          ...form.getHeaders(),
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
        }
      });
      fs.unlinkSync(file.path);
      return res.json({ meta, remote: response.data });
    } catch (err) {
      console.error('OpenAI file upload failed:', err?.response?.data || err.message);
      return res.status(200).json({ meta, warning: 'Uploaded locally; remote upload failed' });
    }
  }

  res.json({ meta, info: 'File stored locally (uploads/). Set OPENAI_API_KEY to forward to OpenAI Files API.' });
});

/* ---------- CHAT ENDPOINT ---------- */
/**
 * POST /projects/:id/chat
 * body: { promptId?: number, prompt?: string }
 */
app.post('/projects/:id/chat', authMiddleware, async (req, res) => {
  const pId = parseInt(req.params.id);
  const { promptId, prompt } = req.body;

  const project = await prisma.project.findUnique({ where: { id: pId }});
  if (!project || project.ownerId !== req.user.id) return res.status(404).json({ error: 'Project not found' });

  let messageText = prompt || '';
  if (promptId) {
    const prm = await prisma.prompt.findUnique({ where: { id: promptId }});
    if (!prm) return res.status(404).json({ error: 'Prompt not found' });
    messageText = prm.content;
  }
  if (!messageText) return res.status(400).json({ error: 'prompt or promptId required' });

  if (!process.env.OPENAI_API_KEY) {
    return res.json({ model: 'mock', output: `Mock reply to: ${messageText}` });
  }

  try {
    const resp = await axios.post(
      'https://api.openai.com/v1/responses',
      {
        model: "gpt-4o-mini",
        input: messageText
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 120000
      }
    );
    res.json({ provider: 'openai', raw: resp.data });
  } catch (err) {
    console.error('LLM call error:', err?.response?.data || err.message);
    res.status(500).json({ error: 'LLM call failed', detail: err?.response?.data || err.message });
  }
});

app.get('/', (req, res) => res.send('Chatbot Platform API is running.'));
app.listen(PORT, () => console.log(`Server started on http://localhost:${PORT}`));
