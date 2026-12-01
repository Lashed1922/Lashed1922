// Gera as imagens do perfil a partir dos arquivos HTML em /editar e monta o README.
// Uso local:  npm install  &&  node scripts/render.mjs
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ed = path.join(raiz, 'editar');
const saida = path.join(raiz, 'imagens');
fs.mkdirSync(saida, { recursive: true });

const usuario = process.env.GH_USUARIO || process.env.GITHUB_REPOSITORY_OWNER || 'Lashed1922';

// ---------- dados reais de contribuição ----------
async function contribuicoes() {
  const token = process.env.GITHUB_TOKEN;
  if (token) {
    try {
      const q = `query($l:String!){user(login:$l){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
      const r = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'perfil-render' },
        body: JSON.stringify({ query: q, variables: { l: usuario } }),
      });
      const j = await r.json();
      const cal = j.data.user.contributionsCollection.contributionCalendar;
      const dias = cal.weeks.flatMap(w => w.contributionDays.map(d => ({ d: d.date, n: d.contributionCount })));
      const dados = { total: cal.totalContributions, dias };
      fs.writeFileSync(path.join(ed, 'contribuicoes.json'), JSON.stringify(dados));
      console.log('contribuições: dados reais da API (' + dados.total + ')');
      return dados;
    } catch (e) { console.warn('API de contribuições falhou:', e.message); }
  }
  const f = path.join(ed, 'contribuicoes.json');
  if (fs.existsSync(f)) { console.log('contribuições: arquivo salvo'); return JSON.parse(fs.readFileSync(f, 'utf8')); }
  console.log('contribuições: sem dados (usando exemplo)');
  return {};
}


// ---------- textos editáveis (editar/textos.txt) ----------
function lerTextos() {
  const f = path.join(ed, 'textos.txt');
  const sec = {}; let atual = null;
  for (const bruta of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const l = bruta.trim();
    if (!l || l.startsWith('#') && !l.startsWith('##')) continue;
    if (l.startsWith('##')) { atual = l.replace(/^##\s*/, '').toUpperCase(); sec[atual] = { campos: {}, itens: [] }; continue; }
    if (!atual) continue;
    const m = l.match(/^\[(x| )\]\s*(.*)$/i);
    if (m) { sec[atual].itens.push({ ok: m[1].toLowerCase() === 'x', texto: m[2] }); continue; }
    const i = l.indexOf(':');
    if (i > 0) sec[atual].campos[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim();
  }
  return sec;
}
const T = lerTextos();
const cardsTxt = Object.keys(T).filter(k => /^CARD\s*\d+/.test(k))
  .sort((a, b) => parseInt(a.replace(/\D/g, '')) - parseInt(b.replace(/\D/g, ''))).map(k => T[k].campos);

const dados = await contribuicoes();
const navegador = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--force-color-profile=srgb'],
  defaultViewport: { width: 1300, height: 1200, deviceScaleFactor: 2 },
});


// preenche banner, sobre, títulos e rodapé com o que está em textos.txt
function aplicarTextos(T) {
  const c = k => (T[k] && T[k].campos) || {};
  const set = (sel, v) => { const el = document.querySelector(sel); if (el && v) el.textContent = v; };
  if (document.querySelector('#banner')) {
    const b = c('BANNER');
    set('#banner .pre', b.chamada); set('#banner h1', b.titulo); set('#banner .sub', b.subtitulo);
    const alvo = document.querySelector('#banner .alvo');
    if (alvo && b.missao_principal) alvo.lastChild.textContent = b.missao_principal;
    const ul = document.querySelector('#banner .missao ul');
    const itens = (T.MISSOES && T.MISSOES.itens) || [];
    if (ul && itens.length) {
      ul.innerHTML = '';
      for (const it of itens) { const li = document.createElement('li'); if (it.ok) li.className = 'ok'; li.innerHTML = '<i></i>'; li.append(it.texto); ul.append(li); }
    }
    const s = c('SOBRE');
    set('#sobre .pre', s.chamada); set('#sobre h2', s.nome); set('#sobre .info p', s.bio);
    const m = document.querySelector('#sobre .chips .chip:last-child .b'); if (m && s.missao) m.textContent = s.missao;
  }
  if (document.querySelector('[data-img="titulo-sobre"]')) {
    const t = c('TITULOS');
    for (const k of ['sobre', 'diario', 'amuletos', 'trilha']) {
      if (!t[k]) continue;
      const [h, sm] = t[k].split('|').map(x => x.trim());
      const el = document.querySelector(`[data-img="titulo-${k}"]`);
      if (el) { el.querySelector('h2').textContent = h; el.querySelector('small').textContent = sm || ''; }
    }
    const r = document.querySelector('[data-img="rodape"] div:last-child'); if (r && t.rodape) r.textContent = t.rodape;
  }
}

async function abrir(arquivo) {
  const p = await navegador.newPage();
  await p.evaluateOnNewDocument(d => { window.__DADOS__ = d; }, dados);
  await p.goto(pathToFileURL(path.join(ed, arquivo)).href, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await new Promise(r => setTimeout(r, 400));
  return p;
}
async function fotografar(p) {
  const feitos = [];
  for (const el of await p.$$('[data-img]')) {
    const nome = await el.evaluate(e => e.dataset.img);
    const buf = await el.screenshot({ omitBackground: true });
    await sharp(buf).png({ palette: true, quality: 90, effort: 8, compressionLevel: 9 }).toFile(path.join(saida, nome + '.png'));
    feitos.push(nome);
  }
  return feitos;
}

// 1) cards primeiro (os números do banner dependem deles)
let p = await abrir('cards.html');
await p.evaluate(lista => {
  const e = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const a = s => e(s).replace(/"/g, '&quot;');
  document.querySelector('.grade').innerHTML = lista.map((c, i) => {
    const n = String(i + 1).padStart(2, '0');
    const estado = ['concluido', 'andamento', 'vazio'].includes((c.estado || '').toLowerCase()) ? c.estado.toLowerCase() : 'vazio';
    const vazio = estado === 'vazio';
    const slot = vazio ? `<b>?</b><span>${e(c.personagem || '')}</span>` : '';
    const ret = c.retrato || 'retrato-1.png';
    return `<article class="card ${estado}" data-img="card-${n}" data-url="${a(c.link || '')}">
      <img class="retrato" src="retratos/${a(ret)}" alt=""><div class="slot">${slot}</div><div class="selo"></div>
      <div class="texto"><div class="tag">${e(vazio ? 'Em breve' : c.etiqueta)}</div><h3>${e(vazio ? 'Projeto ainda não revelado' : c.titulo)}</h3>
      <p>${e(vazio ? 'Espaço reservado para a próxima descoberta do diário.' : c.descricao)}</p>
      <div class="rodape"><span class="lang">${e(vazio ? '—' : c.linguagem)}</span><span class="status">${e(vazio ? 'em branco' : c.status)}</span></div></div></article>`;
  }).join('\n');
  return document.fonts.ready;
}, cardsTxt);
await new Promise(r => setTimeout(r, 400));
const cards = await p.evaluate(() => [...document.querySelectorAll('.card[data-img]')].map(c => ({
  img: c.dataset.img, url: c.dataset.url || '',
  concluido: c.classList.contains('concluido'),
  alt: (c.querySelector('h3')?.textContent || '') + '. ' + (c.querySelector('.status')?.textContent || ''),
})));
await fotografar(p); await p.close();
dados.cards = { total: cards.length, concluidos: cards.filter(c => c.concluido).length };

// 2) demais páginas
for (const arq of ['banner.html', 'amuletos.html', 'trilha.html', 'titulos.html']) {
  p = await abrir(arq);
  await p.evaluate(aplicarTextos, T);
  console.log(arq, '→', (await fotografar(p)).join(', '));
  await p.close();
}
await navegador.close();

// ---------- README ----------
const esc = s => s.replace(/"/g, '&quot;');
const html = cards.map(c => {
  const img = `<img src="imagens/${c.img}.png" alt="${esc(c.alt)}" width="32%">`;
  return c.url ? `<a href="${c.url}">${img}</a>` : img;
}).join('\n  ');
const modelo = fs.readFileSync(path.join(raiz, 'README.template.md'), 'utf8');
fs.writeFileSync(path.join(raiz, 'README.md'), modelo.replace('{{CARDS}}', `<p align="center">\n  ${html}\n</p>`));
console.log('README.md gerado com', cards.length, 'cards');
