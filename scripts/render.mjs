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

const dados = await contribuicoes();
const navegador = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--force-color-profile=srgb'],
  defaultViewport: { width: 1300, height: 1200, deviceScaleFactor: 2 },
});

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
