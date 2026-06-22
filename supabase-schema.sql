create table if not exists alunos_faltas (
  id uuid primary key default gen_random_uuid(),
  escola text not null,
  escola_id text not null,
  mes_ano text not null,
  dias_falta text not null,
  nome_aluno text not null,
  turma text not null,
  responsavel text not null,
  celular text not null,
  possui_ficai boolean default false,
  created_at timestamptz default now()
);

create table if not exists ficai (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid references alunos_faltas(id) on delete cascade,
  nome_aluno text not null,
  serie text not null,
  data_ficai date not null,
  motivo_ficai text not null,
  created_at timestamptz default now()
);

create table if not exists observacoes (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid references alunos_faltas(id) on delete cascade,
  observacao text not null,
  administrador text not null,
  created_at timestamptz default now()
);

alter table alunos_faltas enable row level security;
alter table ficai enable row level security;
alter table observacoes enable row level security;

create policy "anon_insert_alunos_faltas" on alunos_faltas for insert to anon with check (true);
create policy "anon_select_alunos_faltas" on alunos_faltas for select to anon using (true);
create policy "anon_update_alunos_faltas" on alunos_faltas for update to anon using (true);
create policy "anon_delete_alunos_faltas" on alunos_faltas for delete to anon using (true);

create policy "anon_insert_ficai" on ficai for insert to anon with check (true);
create policy "anon_select_ficai" on ficai for select to anon using (true);
create policy "anon_update_ficai" on ficai for update to anon using (true);
create policy "anon_delete_ficai" on ficai for delete to anon using (true);

create policy "anon_insert_observacoes" on observacoes for insert to anon with check (true);
create policy "anon_select_observacoes" on observacoes for select to anon using (true);
create policy "anon_update_observacoes" on observacoes for update to anon using (true);
create policy "anon_delete_observacoes" on observacoes for delete to anon using (true);
