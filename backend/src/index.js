import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import QRCode from 'qrcode';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Database
const db = new Database(join(__dirname, 'database.sqlite'));

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS empresas (
    id TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    cnpj TEXT,
    endereco TEXT,
    chave_pix TEXT,
    email TEXT,
    telefone TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  
  CREATE TABLE IF NOT EXISTS clientes (
    id TEXT PRIMARY KEY,
    empresa_id TEXT,
    nome TEXT NOT NULL,
    email TEXT,
    telefone TEXT,
    cpf_cnpj TEXT,
    endereco TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_id) REFERENCES empresas(id)
  );
  
  CREATE TABLE IF NOT EXISTS faturas (
    id TEXT PRIMARY KEY,
    numero TEXT NOT NULL,
    empresa_id TEXT,
    cliente_id TEXT,
    itens TEXT,
    valor_total REAL NOT NULL,
    status TEXT DEFAULT 'pendente',
    pix_qrcode TEXT,
    data_vencimento DATE,
    data_pagamento DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_id) REFERENCES empresas(id),
    FOREIGN KEY (cliente_id) REFERENCES clientes(id)
  );
`);

// Routes - Empresas
app.get('/api/empresas', (req, res) => {
  const empresas = db.prepare('SELECT * FROM empresas LIMIT 1').get();
  res.json(empresas || null);
});

app.post('/api/empresas', (req, res) => {
  const { nome, cnpj, endereco, chave_pix, email, telefone } = req.body;
  const id = uuidv4();
  
  db.prepare(`
    INSERT INTO empresas (id, nome, cnpj, endereco, chave_pix, email, telefone)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, nome, cnpj, endereco, chave_pix, email, telefone);
  
  res.json({ id, success: true });
});

app.put('/api/empresas/:id', (req, res) => {
  const { nome, cnpj, endereco, chave_pix, email, telefone } = req.body;
  const { id } = req.params;
  
  db.prepare(`
    UPDATE empresas SET nome = ?, cnpj = ?, endereco = ?, chave_pix = ?, email = ?, telefone = ?
    WHERE id = ?
  `).run(nome, cnpj, endereco, chave_pix, email, telefone, id);
  
  res.json({ success: true });
});

// Routes - Clientes
app.get('/api/clientes', (req, res) => {
  const clientes = db.prepare('SELECT * FROM clientes ORDER BY created_at DESC').all();
  res.json(clientes);
});

app.post('/api/clientes', (req, res) => {
  const { empresa_id, nome, email, telefone, cpf_cnpj, endereco } = req.body;
  const id = uuidv4();
  
  db.prepare(`
    INSERT INTO clientes (id, empresa_id, nome, email, telefone, cpf_cnpj, endereco)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, empresa_id, nome, email, telefone, cpf_cnpj, endereco);
  
  res.json({ id, success: true });
});

app.delete('/api/clientes/:id', (req, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM clientes WHERE id = ?').run(id);
  res.json({ success: true });
});

// Routes - Faturas
app.get('/api/faturas', (req, res) => {
  const faturas = db.prepare(`
    SELECT f.*, c.nome as cliente_nome, c.email as cliente_email
    FROM faturas f
    LEFT JOIN clientes c ON f.cliente_id = c.id
    ORDER BY f.created_at DESC
  `).all();
  res.json(faturas.map(f => ({ ...f, itens: JSON.parse(f.itens || '[]') })));
});

app.post('/api/faturas', async (req, res) => {
  const { empresa_id, cliente_id, itens, valor_total, data_vencimento, chave_pix } = req.body;
  const id = uuidv4();
  
  // Get next numero
  const lastFatura = db.prepare('SELECT numero FROM faturas ORDER BY created_at DESC LIMIT 1').get();
  const numero = lastFatura ? String(parseInt(lastFatura.numero) + 1).padStart(4, '0') : '0001';
  
  // Generate PIX QR Code (simplified)
  const pixData = `00020126580014BR.GOV.BCB.PIX01${chave_pix}5204000053039865802BR5925PIX Fatura ${numero}6009 Sao Paulo62070503***6304`;
  const pix_qrcode = await QRCode.toDataURL(pixData);
  
  db.prepare(`
    INSERT INTO faturas (id, numero, empresa_id, cliente_id, itens, valor_total, pix_qrcode, data_vencimento)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, numero, empresa_id, cliente_id, JSON.stringify(itens), valor_total, pix_qrcode, data_vencimento);
  
  res.json({ id, numero, pix_qrcode, success: true });
});

app.patch('/api/faturas/:id/pagar', (req, res) => {
  const { id } = req.params;
  db.prepare(`
    UPDATE faturas SET status = 'pago', data_pagamento = CURRENT_DATE WHERE id = ?
  `).run(id);
  res.json({ success: true });
});

// Routes - Dashboard Stats
app.get('/api/stats', (req, res) => {
  const totalFaturas = db.prepare('SELECT COUNT(*) as count, COALESCE(SUM(valor_total), 0) as total FROM faturas WHERE status = "pago"').get();
  const pendentes = db.prepare('SELECT COUNT(*) as count FROM faturas WHERE status = "pendente"').get();
  const clientes = db.prepare('SELECT COUNT(*) as count FROM clientes').get();
  
  res.json({
    total_faturas: totalFaturas.count,
    valor_total: totalFaturas.total,
    pendentes: pendentes.count,
    clientes: clientes.count
  });
});

app.listen(PORT, () => {
  console.log(`🚀 PIX Fatura Pro API rodando na porta ${PORT}`);
});
