# Guia de Deploy na Vercel — QualiControl

Este documento descreve passo a passo como realizar a publicação (deploy) da plataforma **QualiControl** utilizando a **Vercel** de modo simples e otimizado, além de vincular de forma persistente o seu banco de dados Supabase.

---

## 📋 Pré-requisitos

Antes de iniciar, certifique-se de que você possui:
1. Uma conta ativa na [Vercel](https://vercel.com).
2. Uma conta e um projeto criado no [Supabase](https://supabase.com).
3. O código desta aplicação hospedado em um repositório Git (GitHub, GitLab ou Bitbucket).

---

## 🚀 Passo a Passo do Deploy

### Passo 1: Obter as Credenciais do Supabase
1. Acesse o painel do [Supabase](https://supabase.com) e entre em seu projeto.
2. No menu lateral, acesse **Project Settings** (ícone de engrenagem) e depois clique em **API**.
3. Na seção **Project API Keys**, encontre e copie as duas chaves principais:
   * **Project URL**: Uma URL começando com `https://...`
   * **API Key (anon/public)**: Uma chave longa com o rótulo `anon public`.

---

### Passo 2: Publicar o Repositório no Git (Exemplo: GitHub)
1. Crie um novo repositório privado ou público em seu **GitHub**.
2. Suba todos os arquivos deste projeto para o seu repositório:
   ```bash
   git init
   git add .
   git commit -m "feat: setup QualiControl with evidence images and custom dates"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
   git push -u origin main
   ```

---

### Passo 3: Importar o Projeto na Vercel
1. Acesse o painel da [Vercel](https://vercel.com).
2. Clique no botão **"Add New..."** e selecione **"Project"**.
3. Selecione o repositório Git do projeto que você acabou de criar e clique em **"Import"**.

---

### Passo 4: Configurar as Variáveis de Ambiente na Vercel
Este passo é crucial para ativar a integração em tempo real com o banco de dados. Na mesma tela de configuração do projeto da Vercel:

1. Expanda a seção **"Environment Variables"**.
2. Adicione as duas variáveis copiadas no **Passo 1**:
   
   * **Variável 1**:
     * **Key**: `VITE_SUPABASE_URL`
     * **Value**: *[Insira a URL do seu Supabase aqui]*
   
   * **Variável 2**:
     * **Key**: `VITE_SUPABASE_ANON_KEY`
     * **Value**: *[Insira a chave pública "anon/public" do seu Supabase aqui]*

*(Opcional)* Se você configurou uma senha mestre para modificação de dados da plataforma, defina também:
* **Key**: `VITE_OPERATIONS_PASSWORD` (caso queira gerenciar controle de segurança).

---

### Passo 5: Iniciar o Deploy
1. Certifique-se de que a Vercel detectou o FrameworkPreset correta como **Vite**.
2. O diretório de saída do build é automaticamente identificado como `dist` pela Vercel. Não há necessidade de alterar nenhuma linha de comando de Build padrão.
3. Clique em **"Deploy"**.

Aguarde cerca de 1 a 2 minutos para que a Vercel compile a aplicação e gere a URL pública de produção do seu painel corporativo.

---

## 🔒 Configuração Opcional: Banco de Dados Supabase (SQL)

Para que o salvamento funcione corretamente na tabela no Supabase, certifique-se de executar no console SQL (**SQL Editor**) do seu painel do Supabase o script abaixo para a correta estrutura das tabelas híbridas que agora suportam anexação de imagens Base64 e data informada:

```sql
create table if not exists inspections (
  id uuid primary key default gen_random_uuid(),
  product_name text not null,
  batch_number text not null,
  category text not null,
  inspector_name text not null,
  quantity_audited integer not null,
  quantity_passed integer not null,
  quantity_failed integer not null,
  checklist jsonb not null,
  defects text[] default '{}'::text[],
  status text not null,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  inspection_date date default current_date,
  images text[] default '{}'::text[]
);

-- Ativar RLS (Row Level Security) opcionalmente, ou configurar permissões públicas
alter table inspections enable row level security;

create policy "Permitir leitura pública" on inspections
  for select using (true);

create policy "Permitir inserção pública" on inspections
  for insert with check (true);
```

Pronto! Sua plataforma **QualiControl** está com o deploy ativo na Vercel em alta performance e sincronizando todos as laudos com fotos em tempo real.
