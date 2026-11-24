const express = require('express');
const session = require('express-session');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const PIX_KEY = process.env.PIX_KEY || '';
const PIX_NAME = process.env.PIX_NAME || 'GEOVANE SANTOS';
const PIX_CITY = process.env.PIX_CITY || 'SAO PAULO';
const DB_FILE = path.join(__dirname, 'data.json');

if (!ADMIN_PASSWORD) {
  console.error('Configure ADMIN_PASSWORD nas variáveis de ambiente antes de iniciar.');
  process.exit(1);
}

app.use(express.json());
app.use(express.urlencoded({extended:true}));
app.use(session({
  secret: process.env.SESSION_SECRET || 'troque-esta-chave-de-sessao',
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 8*60*60*1000 }
}));
app.use(express.static(path.join(__dirname, 'public')));

function loadDB() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
  catch { return { students: [] }; }
}
function saveDB(db) { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }
function auth(req,res,next) { if (!req.session.admin) return res.status(401).json({error:'Não autorizado'}); next(); }
function crc16(payload) {
  let crc = 0xFFFF;
  for (let i=0;i<payload.length;i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j=0;j<8;j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
    crc &= 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4,'0');
}
function field(id, value) { return id + String(value.length).padStart(2,'0') + value; }
function pixPayload(key) {
  const gui = field('00','br.gov.bcb.pix') + field('01',key);
  const merchant = field('00',gui);
  const payload = field('00','01') + field('26',merchant) + field('52','0000') +
    field('53','986') + field('54','19.90') + field('58','BR') +
    field('59',PIX_NAME.slice(0,25)) + field('60',PIX_CITY.slice(0,15)) +
    field('62',field('05','***')) + '6304';
  return payload + crc16(payload);
}
app.get('/api/config', async (req,res) => {
  if (!PIX_KEY) return res.json({price:'R$ 19,90', pixKey:'', qr:null});
  try {
    const payload = pixPayload(PIX_KEY);
    const qr = await QRCode.toDataURL(payload, {width:300, margin:2});
    res.json({price:'R$ 19,90', pixKey:PIX_KEY, qr});
  } catch { res.status(500).json({error:'Não foi possível gerar o QR Code.'}); }
});
app.post('/api/enroll', (req,res) => {
  const {name,email,transactionId} = req.body || {};
  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !transactionId)
    return res.status(400).json({error:'Preencha nome, e-mail e identificador/comprovante da transferência.'});
  const db = loadDB();
  if (db.students.some(s => s.email.toLowerCase() === email.toLowerCase()))
    return res.status(409).json({error:'Já existe um cadastro com este e-mail. Se necessário, fale com o suporte.'});
  db.students.push({id:Date.now().toString(36),name,email,transactionId,status:'pending',createdAt:new Date().toISOString()});
  saveDB(db);
  res.json({ok:true,message:'Cadastro enviado. O acesso será liberado após a conferência manual do pagamento.'});
});
app.post('/api/admin/login', (req,res) => {
  if (req.body.password !== ADMIN_PASSWORD) return res.status(401).json({error:'Senha incorreta.'});
  req.session.admin = true; res.json({ok:true});
});
app.post('/api/admin/logout', auth, (req,res) => { req.session.destroy(()=>res.json({ok:true})); });
app.get('/api/admin/students', auth, (req,res) => res.json(loadDB().students));
app.post('/api/admin/students/:id/approve', auth, (req,res) => {
  const db=loadDB(); const s=db.students.find(x=>x.id===req.params.id);
  if(!s) return res.status(404).json({error:'Cadastro não encontrado.'});
  s.status='approved'; s.approvedAt=new Date().toISOString(); saveDB(db); res.json({ok:true});
});
app.post('/api/admin/students/:id/reject', auth, (req,res) => {
  const db=loadDB(); const s=db.students.find(x=>x.id===req.params.id);
  if(!s) return res.status(404).json({error:'Cadastro não encontrado.'});
  s.status='rejected'; saveDB(db); res.json({ok:true});
});
app.get('/api/course', (req,res) => {
  const email=String(req.query.email||'').toLowerCase();
  const student=loadDB().students.find(s=>s.email.toLowerCase()===email && s.status==='approved');
  if(!student) return res.status(403).json({error:'Acesso ainda não aprovado.'});
  res.json({name:student.name, modules:[
    {title:'Módulo 1 — Primeiros passos',lessons:['Como funciona vender em marketplaces','Shopee x Mercado Livre: por onde começar','Como organizar sua rotina de vendedor']},
    {title:'Módulo 2 — Produtos e fornecedores',lessons:['Como encontrar fornecedores','Como avaliar preço e margem','Cuidados ao vender sem estoque próprio']},
    {title:'Módulo 3 — Criando anúncios',lessons:['Título e descrição que explicam o produto','Fotos, ficha técnica e variações','Preço, frete e estoque: como preencher']},
    {title:'Módulo 4 — Primeiras vendas',lessons:['Como acompanhar pedidos','Atendimento e reputação','Erros comuns de iniciantes']},
    {title:'Módulo 5 — Organização e crescimento',lessons:['Controle de custos e lucro','Como analisar visitas e conversão','Plano de ação para os próximos 30 dias']}
  ]});
});
app.listen(PORT,()=>console.log(`VendedorDoZero rodando na porta ${PORT}`));
