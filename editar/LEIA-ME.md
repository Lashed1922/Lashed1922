# Como editar o seu perfil

Tudo que aparece no perfil vem destes arquivos. Você edita o texto, salva (commit) e, em cerca de 1 minuto, a Action **"Gerar imagens do perfil"** refaz as imagens e o README sozinha.

| Arquivo | O que muda |
| --- | --- |
| `cards.html` | Os cards do Diário de campo (título, descrição, linguagem, status, link). Há 3 concluídos e 6 em branco. |
| `banner.html` | Título do banner, lista de missões, texto do "Sobre". O número de contribuições entra sozinho. |
| `amuletos.html` | As ferramentas (nome, custo em entalhes, ícone). |
| `titulos.html` | Os títulos de cada seção e o rodapé. |
| `trilha.html` | O gráfico de contribuições (atualiza sozinho todo dia). |

## Editar pelo navegador
1. Abra o arquivo no GitHub (por exemplo `editar/cards.html`) e clique no lápis.
2. Troque o texto. Os comentários `<!-- ... -->` explicam cada parte.
3. Clique em **Commit changes**. Aguarde 1 a 2 minutos e atualize o perfil (Ctrl+F5).

## Preencher um card em branco
No `cards.html`, troque `class="card vazio"` por `class="card concluido"` (ou `andamento`), escreva o texto, coloque o link em `data-url` e escolha o retrato em `<img class="retrato" src="retratos/...">`.

## Trocar os retratos
Coloque o PNG novo na pasta `editar/retratos/` (proporção 3:4, por exemplo 300x400) e aponte o `src` para ele. Já existem cinco medalhões prontos (azul, verde, cinza, branco e vermelho).

Prompt sugerido para Gemini ou ChatGPT:
> Retrato de personagem de Hollow Knight, [NOME], estilo desenho à mão do jogo, fundo azul escuro liso, proporção 3:4, sem texto.

## Testar no computador (opcional)
```
npm install
node scripts/render.mjs
```
Precisa do Google Chrome instalado. As imagens saem em `imagens/` e o `README.md` é refeito.
