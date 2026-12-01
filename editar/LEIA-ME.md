# Como editar o perfil

Quase tudo se edita em **um único arquivo de texto: `editar/textos.txt`**.

1. Abra `editar/textos.txt` no GitHub e clique no lápis (Edit).
2. Mude só o que vem depois dos dois pontos (`titulo: ...`, `bio: ...`).
3. Clique em *Commit changes*. Em cerca de 1 minuto as imagens se refazem sozinhas.

No arquivo você muda: banner, lista de missões ([x] concluída, [ ] em aberto), texto do "Sobre", títulos das seções e os 9 diários de campo.

## Preencher um diário em branco
No bloco `## CARD 4` (por exemplo), troque `estado: vazio` por `estado: concluido` e acrescente:
```
etiqueta: Texto pequeno em cima
titulo: nome-do-projeto
descricao: Uma ou duas linhas sobre o projeto.
linguagem: Java
status: concluído
retrato: retrato-1.png
link: https://github.com/Lashed1922/nome-do-projeto
```

## Trocar retrato / ícones
Envie o PNG para `editar/retratos/` (ou `editar/icones/`) e use o nome do arquivo no campo `retrato:`.

## Outros arquivos (só se quiser mexer no visual)
- `amuletos.html`: ferramentas e custos dos amuletos.
- `estilo.css`, `banner.html`, `cards.html`: aparência.

## Contribuições
O número vem de `editar/contribuicoes.json` (todas as contribuições, inclusive privadas). Para atualizar automaticamente, crie um token pessoal (leitura) e salve como segredo `PERFIL_TOKEN` em Settings → Secrets → Actions.
