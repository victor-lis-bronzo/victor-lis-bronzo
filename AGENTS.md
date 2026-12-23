# Perfil em Minecraft

O `README.md` e tudo em `assets/minecraft/` são **gerados**. O conteúdo vem de `profile/profile.json` e o visual de `profile/build.ts`. Mude a fonte, rode `npm run build` e faça commit da fonte junto com o resultado.

`assets/commit-craft.svg` é de outro dono: um workflow o redesenha todo dia.

## Tarefas

Todas terminam do mesmo jeito: `npm run build` passa e você **olhou** cada imagem alterada, no tamanho real e a 390px de largura (celular).

- **Novo evento:** `npm run event -- "Nome" foto.jpg https://link-do-post` (o link é opcional). Ele vira a primeira página do álbum. A ordem em `events` é a ordem das páginas, e quem passa rápido só vê as primeiras: deixe os mais importantes no começo. Se o corte da foto esconder alguém, ponha `"crop": "top"` (ou `bottom`, `left`, `right`, `attention`) no evento.
- **Nova ferramenta:** `npm run icon -- <slug do simple-icons> "#cor"` e depois inclua `["Nome", "slug"]` em `skills`, tirando outra se já houver 12. Um terceiro argumento, `"#cor"`, preenche os vãos internos do logo (as letras do TypeScript). O ícone está pronto quando dá para reconhecer a marca a 22px sem ler o nome; se não der, retoque o PNG à mão. `python.png` foi retocado: gerar de novo apaga o amarelo.
- **Texto, trajetória ou contato:** edite `profile.json`. Ao mudar cargo, datas ou stack, atualize também `ai.prompt`, que repete esses fatos para as IAs.
- **Nova seção:** escreva uma função em `build.ts` que devolva o Markdown e inclua-a na lista `blocks`. Escolha um objeto do jogo que já faça o papel do conteúdo: livro para texto, progressos para carreira, inventário para ferramentas, álbum para fotos, placas para links.

**Capa do LinkedIn:** `npm run linkedin -- <pasta>` desenha os modelos com o mesmo tema (`profile/linkedin.ts`). A foto do perfil cobre o canto inferior esquerdo: não ponha nada ali. Não faz parte do README, então salve fora do repositório.

## Regras do visual

- **A página é toda em inglês**, inclusive `alt`, datas e pergunta para as IAs. Só este guia é em português.
- **Prova antes de enfeite.** Um recrutador precisa achar, nesta ordem: resumo em texto real (`summary`, para copiar, buscar e traduzir), livro, projetos com link (`projects`) e trajetória. O álbum vem depois.
- **Dois projetos à vista, os mais fortes.** Escolha pelo que prova de back-end (arquitetura, testes, uso real), com README em inglês. Os outros vão em `moreProjects`, que só aparece no "More".
- **Só fatos do dono.** Não invente números, cargo nem resultado. `summary`, `about`, `trajectory` e `ai.prompt` contam a mesma história: ao mudar um, confira os outros. A trajetória segue a data de início, e o emprego atual leva `"current": true`. A Waywize fica em roxo (`"special": true`), por gosto do dono. `experience` repete a trajetória em texto, com datas completas, para quem não lê imagem.
- **Essencial à vista, resto recolhido.** Um recrutador lê a página em segundos. À vista ficam 12 ferramentas, as duas páginas de "Sobre mim" e 3 linhas curtas por etapa da trajetória. Todo o resto vai no único "Ver mais", no fim da página. O dono pediu "a cara do Mine, mas clean": para algo entrar à vista, algo sai.
- **O rodapé é uma cena só.** Duas placas pequenas e, entre elas, um mural de madeira com o card do commit-craft; botões de IA na terra. O `text` de cada contato aparece só no `alt`.
- **"Sobre mim" lidera, commit-craft é detalhe.** O livro vem logo após o topo e conta histórias concretas ("faltava leitor para testar? criei um emulador"). Uma versão com resumo de currículo foi rejeitada como "sem alma". Todo fato precisa ser verdadeiro e verificável nos repositórios ou com o dono. O tom aprovado é direto e confiante, com perguntas curtas e respostas concretas. Cada página abre com um quadro pequeno (foto ou item do jogo), título e etiqueta.
- **O livro se lê de relance.** Fonte de pixel cansa em parágrafo longo: use frases curtas, ou pares `["pergunta", "resposta"]` de uma linha cada, com no máximo 6 linhas por página. Confira se as quebras caem em pausas naturais e, se não caírem, mude a frase. Parágrafo corrido de 6 linhas e texto contornando a foto foram testados e rejeitados.
- **Marca real, estilo do jogo.** Ferramentas usam o próprio logo em pixel art. Itens do Minecraft representando ferramentas foram testados e rejeitados: ninguém entende que redstone é Redis.
- **Uma grade de pixels.** Tudo é desenhado em um `Canvas` de 420px de largura e ampliado 4x. A exceção é o livro, com 380px, para a letra sair maior. Texto usa a fonte do jogo em tamanho inteiro (1 ou 2). Só as fotos têm resolução maior.
- **Texto que não cabe quebra o build.** Encurte o texto; o limite protege a moldura.
- **Toda imagem com informação tem `alt`** com o mesmo conteúdo, porque leitores de tela e buscas não leem a imagem.

## Limites do GitHub

- Um link dentro de um SVG não funciona no README. Cada coisa clicável é uma imagem própria dentro de `<a>`, e por isso botões e placas são separados. O álbum é uma imagem só, então os links dos eventos ficam no "Ver mais".
- Imagens lado a lado só se encaixam sem espaço entre as tags, com `align="top"` e larguras que somem 100%.
- SVG não carrega fontes nem imagens externas: tudo vai embutido. Animação só com CSS, e com `prefers-reduced-motion` a imagem parada precisa fazer sentido sozinha.
- O card do commit-craft tem 204x86, muda todo dia e entra na metade do tamanho, onde os pixels continuam nítidos. O README não sobrepõe imagens, então o mural é montado em pedaços em volta dele. Se o card mudar de proporção, ajuste `CARD` em `build.ts`.
- Cada linha de imagens tem no mínimo 24px na tela, senão aparece uma fresta embaixo. No celular isso são 30 pixels do `Canvas` (`ROW_MIN`).
- O nome de cada imagem leva o hash do conteúdo. O GitHub guarda imagens em cache pelo caminho e ignora `?v=`; sem isso, visitantes veem pedaços novos e antigos misturados.

## Privacidade

O perfil não mostra e-mail, por escolha do dono. Fotos entram pelo `npm run event`, que remove os metadados, inclusive a localização.
