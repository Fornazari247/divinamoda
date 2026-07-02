# Manual completo - publicar Divina Moda

Arquivo pronto:

`outputs/divina-moda-site-pronto.zip`

Pasta pronta:

`outputs/divina-moda-site-pronto`

## O que ja esta pronto

- Nome do site: Divina Moda.
- Produtos do Drive ja importados no Supabase.
- 102 produtos no banco.
- 77 tenis.
- 17 marcas de tenis: Adidas, All Star, Asics, Fila, Gucci, Hugo Boss, Lacoste, Miu Miu, Mizuno, New Balance, Nike, Oakley, Olympikus, On Cloud, Puma, Reserva e Vans.
- Precos recalculados com lucro.
- Carrinho limpa sozinho depois de 24 horas.
- Categoria Tenis abre leque de marcas.
- Categorias Camisa, Calças, Bermudas e Chinelos tambem aparecem como abas.
- Qualquer categoria selecionada pode abrir leque de marca/subcategoria pela seta.
- Produto tem escolha de cor/modelo e tamanho.
- Textos antigos de disponibilidade foram removidos.
- Nome estranho de categoria foi corrigido.
- Nao ha link de pasta do Drive aparecendo no site.

## Conta dos precos

Formula usada:

`preco final = valor do catalogo + R$ 8,75 frete + R$ 5,00 caixa + R$ 1,00 papel seda + R$ 46,00 lucro`

Total somado em cada produto:

`valor do catalogo + R$ 60,75`

Lucro:

- R$ 46,00 por par.
- R$ 2.300,00 a cada 50 pares.

Exemplos:

- Borough MID: R$ 160,75.
- Boss Tratorado: R$ 170,75.
- Reserva: R$ 180,75.
- Gucci GG: R$ 190,75.
- TN Importado: R$ 200,75.
- Adizero Importado: R$ 255,75.
- Adizero RC: R$ 95,75.

## Como subir no GitHub

1. Abra o GitHub.
2. Entre na conta `fornazarinegocios-cmd`.
3. Abra o repositorio:

   `https://github.com/fornazarinegocios-cmd/divinostore`

4. Se o repositorio estiver vazio, clique em `uploading an existing file`.
5. Se ja tiver arquivos, clique em `Add file` e depois `Upload files`.
6. Abra a pasta `outputs/divina-moda-site-pronto`.
7. Arraste para o GitHub estes itens:

   - `index.html`
   - `admin.html`
   - `README.md`
   - `vercel.json`
   - pasta `css`
   - pasta `js`
   - pasta `sql`

8. No campo de mensagem do commit, escreva:

   `Publica site Divina Moda`

9. Clique em `Commit changes`.

## Como subir na Vercel

1. Abra:

   `https://vercel.com/new`

2. Escolha `Import Git Repository`.
3. Selecione o repositorio:

   `fornazarinegocios-cmd/divinostore`

4. Em `Project Name`, use:

   `divinostore`

5. Em framework, deixe como `Other` ou `Static`.
6. Nao precisa configurar Build Command.
7. Nao precisa configurar Output Directory.
8. Clique em `Deploy`.

## Se a Vercel pedir permissao do GitHub

1. Clique em `Adjust GitHub App Permissions` ou `Configure GitHub App`.
2. Escolha a conta `fornazarinegocios-cmd`.
3. Marque o repositorio `divinostore`.
4. Confirme em `Install` ou `Save`.
5. Volte para a Vercel e importe o repositorio novamente.

## Como conferir depois de publicar

Abra o site publicado e confira:

- O titulo aparece como `Divina Moda`.
- As abas aparecem: Todos, Tenis, Camisa, Calças, Bermudas, Chinelos.
- Ao clicar em Tenis, aparece uma barra com seta.
- Ao clicar na seta, abre o leque de marcas.
- Ao clicar em Nike, Adidas ou outra marca, filtra os produtos.
- Ao abrir um produto, aparecem cor/modelo e tamanho.
- Ao adicionar no carrinho, o produto aparece no carrinho.
- Se o cliente voltar depois de 24 horas, o carrinho antigo some.

## Observacao importante

O banco Supabase ja foi atualizado. Se o site nao mostrar produtos depois de publicar, normalmente e cache do navegador ou permissao do Supabase. Nesse caso, aguarde alguns minutos e atualize a pagina.
