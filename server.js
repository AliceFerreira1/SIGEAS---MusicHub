const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let db = { users: [], musics: [], favorites: {} };

function carregarBanco() {
  if (fs.existsSync('db.json')) {
    db = JSON.parse(fs.readFileSync('db.json'));
  }
}

function salvarBanco() {
  fs.writeFileSync('db.json', JSON.stringify(db, null, 2));
}

carregarBanco();

// cria usuário padrão admin se não existir
if (!db.users.find(u => u.tipo === 'Admin')) {
  const adminUser = {
    id: Date.now(),
    nome: 'Admin',
    email: 'admin@musichub.com',
    senha: '123456',
    tipo: 'Admin'
  };
  db.users.push(adminUser);
  salvarBanco();
  console.log('Usuário admin padrão criado: email admin@musichub.com | senha 123456');
}

function ehAdmin(req) {
  return req.headers['x-tipo-usuario'] === 'Admin';
}

// Rotas de usuário
app.post('/signup', (req, res) => {
  const { nome, email, senha } = req.body;
  if (!nome || !email || !senha) {
    return res.status(400).json({ erro: 'Preencha nome, email e senha.' });
  }
  if (db.users.find(u => u.email === email)) {
    return res.status(400).json({ erro: 'Email já cadastrado.' });
  }
  const user = { id: Date.now(), nome, email, senha, tipo: 'User' };
  db.users.push(user);
  salvarBanco();
  res.json(user);
});

app.post('/login', (req, res) => {
  const { email, senha } = req.body;
  const user = db.users.find(u => u.email === email && u.senha === senha);
  if (!user) return res.status(400).json({ erro: 'Credenciais inválidas.' });
  res.json(user);
});

// Perfil (visualizar/atualizar)
app.get('/users/:id', (req, res) => {
  const user = db.users.find(u => String(u.id) === String(req.params.id));
  if (!user) return res.status(404).json({ erro: 'Usuário não encontrado.' });
  res.json(user);
});

app.put('/users/:id', (req, res) => {
  const user = db.users.find(u => String(u.id) === String(req.params.id));
  if (!user) return res.status(404).json({ erro: 'Usuário não encontrado.' });
  const { nome, email } = req.body;
  if (nome) user.nome = nome;
  if (email) user.email = email;
  salvarBanco();
  res.json(user);
});

// Rotas de músicas
app.get('/musics', (req, res) => {
  res.json(db.musics);
});

app.post('/musics', (req, res) => {
  if (!ehAdmin(req)) return res.status(403).json({ erro: 'Apenas Admin pode cadastrar músicas.' });
  const { nome, artista, link } = req.body;
  if (!nome || !artista || !link) {
    return res.status(400).json({ erro: 'Preencha nome, artista e link.' });
  }
  const m = { id: Date.now(), nome, artista, link };
  db.musics.push(m);
  salvarBanco();
  res.json(m);
});

app.put('/musics/:id', (req, res) => {
  if (!ehAdmin(req)) return res.status(403).json({ erro: 'Apenas Admin pode editar músicas.' });
  const m = db.musics.find(x => String(x.id) === String(req.params.id));
  if (!m) return res.status(404).json({ erro: 'Música não encontrada.' });
  const { nome, artista, link } = req.body;
  if (nome) m.nome = nome;
  if (artista) m.artista = artista;
  if (link) m.link = link;
  salvarBanco();
  res.json(m);
});

app.delete('/musics/:id', (req, res) => {
  if (!ehAdmin(req)) return res.status(403).json({ erro: 'Apenas Admin pode deletar músicas.' });
  db.musics = db.musics.filter(x => String(x.id) !== String(req.params.id));
  salvarBanco();
  res.json({ ok: true });
});

// Favoritos (User)
app.post('/fav', (req, res) => {
  const { userId, musicId } = req.body;
  if (!userId || !musicId) return res.status(400).json({ erro: 'userId e musicId são obrigatórios.' });
  if (!db.favorites[userId]) db.favorites[userId] = [];
  if (!db.favorites[userId].includes(musicId)) db.favorites[userId].push(musicId);
  salvarBanco();
  res.json({ ok: true });
});

app.get('/fav/:userId', (req, res) => {
  res.json(db.favorites[req.params.userId] || []);
});

app.delete('/fav', (req, res) => {
  const { userId, musicId } = req.body;
  if (!userId || !musicId) return res.status(400).json({ erro: 'userId e musicId são obrigatórios.' });
  if (db.favorites[userId]) {
    db.favorites[userId] = db.favorites[userId].filter(id => id !== musicId);
  }
  salvarBanco();
  res.json({ ok: true });
});

// Rota raiz -> index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = 3000;
app.listen(PORT, () => console.log(`MusicHub rodando na porta ${PORT}`));
