create table if not exists workspaces (
 id text primary key,user_id uuid not null default auth.uid() references auth.users(id),label text not null,is_primary boolean not null default false,
 is_archived boolean not null default false,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),deleted_at timestamptz);
create table if not exists accounts (
 id text primary key,user_id uuid not null default auth.uid() references auth.users(id),workspace_id text not null,name text not null,balance numeric not null default 0,
 opening_balance numeric not null default 0,balance_as_of text not null,type text not null,account_role text not null default 'spending',provider text not null default 'other',
 include_in_safe_to_spend boolean not null default true,sub_tags text[],created_at timestamptz not null default now(),updated_at timestamptz not null default now(),deleted_at timestamptz);
create table if not exists income_sources (
 id text primary key,user_id uuid not null default auth.uid() references auth.users(id),workspace_id text not null,name text not null,amount numeric not null,
 frequency text not null default 'monthly',next_payday text not null,is_primary_payday_anchor boolean default false,is_confirmed boolean default true,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),deleted_at timestamptz);
create table if not exists bills (
 id text primary key,user_id uuid not null default auth.uid() references auth.users(id),workspace_id text not null,name text not null,amount numeric not null,
 due_date text not null,is_paid boolean not null default false,category text not null,auto_renew boolean not null default false,detected_from_history boolean default false,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),deleted_at timestamptz);
create table if not exists budget_categories (
 id text primary key,user_id uuid not null default auth.uid() references auth.users(id),workspace_id text not null,name text not null,allocated_amount numeric not null default 0,
 spent_amount numeric not null default 0,month text not null,inflation_adjusted_from_2026 boolean default false,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),deleted_at timestamptz);
create table if not exists goals (
 id text primary key,user_id uuid not null default auth.uid() references auth.users(id),workspace_id text not null,name text not null,target_amount numeric not null,
 current_amount numeric not null default 0,deadline text not null,monthly_contribution numeric not null default 0,adjust_for_inflation boolean default false,
 linked_account_id text,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),deleted_at timestamptz);
create table if not exists debts (
 id text primary key,user_id uuid not null default auth.uid() references auth.users(id),workspace_id text not null,name text not null,principal_remaining numeric not null,
 annual_interest_rate numeric not null,minimum_monthly_payment numeric not null,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),deleted_at timestamptz);
create table if not exists transactions (
 id text primary key,user_id uuid not null default auth.uid() references auth.users(id),workspace_id text not null,account_id text not null references accounts(id),
 type text not null,to_account_id text references accounts(id),category_id text not null,amount numeric not null,fee_amount numeric default 0,date text not null,
 imported_at text,is_historical_baseline boolean default false,affects_opening_balance boolean default true,description text not null,payee_or_sender text,payment_channel text,
 source text not null,reference_id text,matched_income_source_id text,tags text[],notes text,is_recurring boolean default false,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),deleted_at timestamptz);
create table if not exists data_bundles (
 id text primary key,user_id uuid not null default auth.uid() references auth.users(id),network text not null,bundle_name text not null,total_volume_mb numeric not null,
 remaining_volume_mb numeric not null,purchase_cost_ngn numeric not null,purchase_date text not null,expiry_date text not null,is_router_plan boolean default false,
 linked_budget_category_id text,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),deleted_at timestamptz);
create table if not exists spending_pattern_profiles (
 id text primary key,user_id uuid not null default auth.uid() references auth.users(id),analysis_year integer not null,data_period_start text not null,
 data_period_end text not null,profile_json jsonb not null,generated_at text not null,updated_at timestamptz not null default now());
create table if not exists pattern_memory_notes (
 id text primary key,user_id uuid not null default auth.uid() references auth.users(id),note text not null,tag text not null,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),deleted_at timestamptz);
create table if not exists settings_synced (
 user_id uuid primary key references auth.users(id),display_name text,currency text not null default 'NGN',active_workspace text not null default 'personal',
 timezone text not null default 'Africa/Lagos',onboarding_state text not null default 'not_started',onboarding_completed_at text,plan_year integer,
 emergency_fund_buffer numeric default 0,inflation_benchmark_rate numeric default 0.1392,last_rollover_payday_key text,updated_at timestamptz not null default now());

create or replace function set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now();return new; end $$;
do $$ declare t text; begin
 foreach t in array array['workspaces','accounts','income_sources','bills','budget_categories','goals','debts','transactions','data_bundles','pattern_memory_notes','settings_synced','spending_pattern_profiles']
 loop execute format('drop trigger if exists set_updated_at on %I',t);execute format('create trigger set_updated_at before update on %I for each row execute function set_updated_at()',t);end loop;
end $$;
alter table workspaces enable row level security;create policy "Owner workspaces policy" on workspaces for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
alter table accounts enable row level security;create policy "Owner accounts policy" on accounts for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
alter table income_sources enable row level security;create policy "Owner income sources policy" on income_sources for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
alter table bills enable row level security;create policy "Owner bills policy" on bills for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
alter table budget_categories enable row level security;create policy "Owner budget categories policy" on budget_categories for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
alter table goals enable row level security;create policy "Owner goals policy" on goals for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
alter table debts enable row level security;create policy "Owner debts policy" on debts for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
alter table transactions enable row level security;create policy "Owner transactions policy" on transactions for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
alter table data_bundles enable row level security;create policy "Owner data bundles policy" on data_bundles for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
alter table spending_pattern_profiles enable row level security;create policy "Owner pattern profiles policy" on spending_pattern_profiles for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
alter table pattern_memory_notes enable row level security;create policy "Owner pattern notes policy" on pattern_memory_notes for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
alter table settings_synced enable row level security;create policy "Owner settings policy" on settings_synced for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
