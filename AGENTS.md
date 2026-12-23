# Perfil em Minecraft

O `README.md` e tudo em `assets/minecraft/` são **gerados**. O conteúdo vem de `profile/profile.json` e o visual de `profile/build.ts`. Mude a fonte, rode `npm run build` e faça commit da fonte junto com o resultado.

`assets/commit-craft.svg` é de outro dono: um workflow o redesenha todo dia.

## Tarefas

Todas terminam do mesmo jeito: `npm run build` passa e você **olhou** cada imagem alterada, no tamanho real e a 390px de largura (celular).

- **Novo evento:** `npm run event -- "Nome" foto.jpg https://link-do-post`. Ele entra em primeiro lugar; os `visibleEvents` primeiros ficam à vista e o resto vai para "Ver mais". Se o corte da foto esconder alguém, ponha `"crop": "top"` (ou `bottom`, `left`, `right`, `attention`) no evento.
- **Nova ferramenta:** `npm run icon -- <slug do simple-icons> "#cor"` e depois inclua `["Nome", "slug"]` em `skills`. Um terceiro argumento, `"#cor"`, preenche os vãos internos do logo (as letras do TypeScript). O ícone está pronto quando dá para reconhecer a marca a 22px sem ler o nome; se não der, retoque o PNG à mão. `python.png` foi retocado: gerar de novo apaga o amarelo.
- **Texto, trajetória ou contato:** edite `profile.json`. Ao mudar cargo, datas ou stack, atualize também `ai.prompt`, que repete esses fatos para as IAs.
- **Nova seção:** escreva uma função em `build.ts` que devolva o Markdown e inclua-a na lista `readme`. Escolha um objeto do jogo que já faça o papel do conteúdo: livro para texto, progressos para carreira, inventário para ferramentas, quadros para fotos, placas para links.

## Regras do visual

- **Essencial à vista, resto recolhido.** Um recrutador lê a página em segundos. São no máximo 4 ferramentas por linha e 4 linhas; a lista completa fica em `moreSkills`. Para algo entrar à vista, algo sai.
- **Marca real, estilo do jogo.** Ferramentas usam o próprio logo em pixel art. Itens do Minecraft representando ferramentas foram testados e rejeitados: ninguém entende que redstone é Redis.
- **Uma grade de pixels.** Tudo é desenhado em um `Canvas` de 420px de largura e ampliado 4x. Texto usa a fonte do jogo em tamanho inteiro (1 ou 2). Só as fotos têm resolução maior.
- **Texto que não cabe quebra o build.** Encurte o texto; o limite protege a moldura.
- **Toda imagem com informação tem `alt`** com o mesmo conteúdo, porque leitores de tela e buscas não leem a imagem.

## Limites do GitHub

- Um link dentro de um SVG não funciona no README. Cada coisa clicável é uma imagem própria dentro de `<a>`, e por isso botões, quadros e placas são separados.
- Imagens lado a lado só se encaixam sem espaço entre as tags, com `align="top"` e larguras que somem 100%.
- SVG não carrega fontes nem imagens externas: tudo vai embutido. Animação só com CSS.

## Privacidade

O perfil não mostra e-mail, por escolha do dono. Fotos entram pelo `npm run event`, que remove os metadados, inclusive a localização.
