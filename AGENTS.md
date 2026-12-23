# Perfil em Minecraft

O `README.md` e tudo em `assets/minecraft/` são **gerados**. O conteúdo vem de `profile/profile.json` e o visual de `profile/build.ts`. Mude a fonte, rode `npm run build` e faça commit da fonte junto com o resultado.

`assets/commit-craft.svg` é de outro dono: um workflow o redesenha todo dia.

## Tarefas

Todas terminam do mesmo jeito: `npm run build` passa e você **olhou** cada imagem alterada, no tamanho real e a 390px de largura (celular).

- **Novo evento:** `npm run event -- "Nome" foto.jpg https://link-do-post`. Ele vira a primeira página do álbum. A ordem em `events` é a ordem das páginas, e quem passa rápido só vê as primeiras: deixe os mais importantes no começo. Se o corte da foto esconder alguém, ponha `"crop": "top"` (ou `bottom`, `left`, `right`, `attention`) no evento.
- **Nova ferramenta:** `npm run icon -- <slug do simple-icons> "#cor"` e depois inclua `["Nome", "slug"]` em `skills`, tirando outra se já houver 12. Um terceiro argumento, `"#cor"`, preenche os vãos internos do logo (as letras do TypeScript). O ícone está pronto quando dá para reconhecer a marca a 22px sem ler o nome; se não der, retoque o PNG à mão. `python.png` foi retocado: gerar de novo apaga o amarelo.
- **Texto, trajetória ou contato:** edite `profile.json`. Ao mudar cargo, datas ou stack, atualize também `ai.prompt`, que repete esses fatos para as IAs.
- **Nova seção:** escreva uma função em `build.ts` que devolva o Markdown e inclua-a na lista `blocks`. Escolha um objeto do jogo que já faça o papel do conteúdo: livro para texto, progressos para carreira, inventário para ferramentas, álbum para fotos, placas para links.

## Regras do visual

- **Essencial à vista, resto recolhido.** Um recrutador lê a página em segundos. À vista ficam 12 ferramentas, as duas páginas de "Sobre mim" (até 6 linhas cada) e 3 linhas curtas por etapa da trajetória. Todo o resto vai no único "Ver mais", no fim da página. O dono pediu "a cara do Mine, mas clean": para algo entrar à vista, algo sai.
- **O rodapé é uma cena só.** Placas de contato e card do commit-craft em pé na grama, botões de IA na terra, sem espaço entre as duas linhas. O `text` de cada contato aparece só no `alt`.
- **"Sobre mim" lidera, commit-craft é detalhe.** O livro com foto vem logo após o topo, em tom de conversa: explica o que ele faz em vez de listar termos. O card fica pequeno, no rodapé.
- **Marca real, estilo do jogo.** Ferramentas usam o próprio logo em pixel art. Itens do Minecraft representando ferramentas foram testados e rejeitados: ninguém entende que redstone é Redis.
- **Uma grade de pixels.** Tudo é desenhado em um `Canvas` de 420px de largura e ampliado 4x. Texto usa a fonte do jogo em tamanho inteiro (1 ou 2). Só as fotos têm resolução maior.
- **Texto que não cabe quebra o build.** Encurte o texto; o limite protege a moldura.
- **Toda imagem com informação tem `alt`** com o mesmo conteúdo, porque leitores de tela e buscas não leem a imagem.

## Limites do GitHub

- Um link dentro de um SVG não funciona no README. Cada coisa clicável é uma imagem própria dentro de `<a>`, e por isso botões e placas são separados. O álbum é uma imagem só, então os links dos eventos ficam no "Ver mais".
- Imagens lado a lado só se encaixam sem espaço entre as tags, com `align="top"` e larguras que somem 100%.
- SVG não carrega fontes nem imagens externas: tudo vai embutido. Animação só com CSS, e com `prefers-reduced-motion` a imagem parada precisa fazer sentido sozinha.
- O card do commit-craft tem 204x86 e entra na metade do tamanho, onde os pixels continuam nítidos. As placas têm a mesma altura dele; se o card mudar de proporção, ajuste `CARD` em `build.ts`.

## Privacidade

O perfil não mostra e-mail, por escolha do dono. Fotos entram pelo `npm run event`, que remove os metadados, inclusive a localização.
