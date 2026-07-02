# Divina Moda Web

Arquivos principais:

- `index.html`: site do cliente, com carrinho e realtime.
- `admin.html`: painel ADM para adicionar, editar, excluir e trocar fotos.
- `js/config.js`: URL, chave publica, tabela, bucket e login do ADM.
- `sql/supabase-setup.sql`: estrutura/policies caso precise recriar o Supabase.

Use sempre por servidor web, não abrindo como `file://`.

Para testar localmente:

```powershell
cd divino-store-web
python -m http.server 5500
```

Depois abra:

- Cliente: `http://localhost:5500/index.html`
- ADM: `http://localhost:5500/admin.html`

Deploy na Vercel:

1. Envie esta pasta `divino-store-web`.
2. O arquivo principal é `index.html`.
3. O painel ficará em `/admin.html`.

Login atual do ADM:

- Usuário: `Fornazari247`
- Senha: `ArvoreDe3Cm.`
