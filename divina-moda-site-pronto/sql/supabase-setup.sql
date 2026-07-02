create table if not exists public.produtos (
  id text primary key,
  nome text not null,
  categoria text default 'Outros',
  descricao text default '',
  entrega text default 'espera',
  prazo text default '',
  preco text default '',
  foto text default '',
  created_at timestamptz default now()
);

alter table public.produtos enable row level security;

drop policy if exists "Produtos public select" on public.produtos;
drop policy if exists "Produtos public insert" on public.produtos;
drop policy if exists "Produtos public update" on public.produtos;
drop policy if exists "Produtos public delete" on public.produtos;

create policy "Produtos public select"
on public.produtos for select
to anon, authenticated
using (true);

create policy "Produtos public insert"
on public.produtos for insert
to anon, authenticated
with check (true);

create policy "Produtos public update"
on public.produtos for update
to anon, authenticated
using (true)
with check (true);

create policy "Produtos public delete"
on public.produtos for delete
to anon, authenticated
using (true);

alter publication supabase_realtime add table public.produtos;

insert into storage.buckets (id, name, public)
values ('produtos', 'produtos', true)
on conflict (id) do update set public = true;

drop policy if exists "Produtos imagens public read" on storage.objects;
drop policy if exists "Produtos imagens public insert" on storage.objects;
drop policy if exists "Produtos imagens public update" on storage.objects;
drop policy if exists "Produtos imagens public delete" on storage.objects;

create policy "Produtos imagens public read"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'produtos');

create policy "Produtos imagens public insert"
on storage.objects for insert
to anon, authenticated
with check (bucket_id = 'produtos');

create policy "Produtos imagens public update"
on storage.objects for update
to anon, authenticated
using (bucket_id = 'produtos')
with check (bucket_id = 'produtos');

create policy "Produtos imagens public delete"
on storage.objects for delete
to anon, authenticated
using (bucket_id = 'produtos');
