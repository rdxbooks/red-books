-- RDX Books : schema + Row Level Security
-- الصق الملف كله في Supabase > SQL Editor ثم اضغط Run.
-- يمكن تشغيله أكثر من مرة. عند أي خطأ لا يتغير شيء (begin/commit).
begin;

-- ===== 1) الجداول =====
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  created_at timestamptz not null default now()
);
alter table public.books
  add column if not exists slug text,
  add column if not exists author text not null default '',
  add column if not exists description text not null default '',
  add column if not exists category text not null default 'أدب',
  add column if not exists cover_url text,
  add column if not exists owner_id uuid default auth.uid() references auth.users(id) on delete set null,
  add column if not exists is_published boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  order_index int not null,
  created_at timestamptz not null default now()
);
alter table public.chapters
  add column if not exists title text not null default '',
  add column if not exists content text not null default '',
  add column if not exists is_published boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

-- مطلوبان لعملية upsert في سكربت الرفع
create unique index if not exists books_slug_key on public.books (slug);
create unique index if not exists chapters_book_order_key on public.chapters (book_id, order_index);
create index if not exists books_owner_idx on public.books (owner_id);

-- تقدم القراءة والمفضلة
create table if not exists public.reading_progress (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  chapter_index int not null default 0,
  is_favorite boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

-- المدراء (لا يمكن تعديله من التطبيق)
create table if not exists public.app_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- ===== 2) الدوال والمشغلات =====
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.app_admins where user_id = auth.uid()) $$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end $$;

-- النشر يحتاج موافقة المدير. صاحب الكتاب يستطيع إخفاءه فقط.
create or replace function public.guard_publish()
returns trigger language plpgsql set search_path = ''
as $$
begin
  -- auth.uid() فارغ في SQL Editor ومع مفتاح service_role
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.is_published = false;
    elsif new.is_published and not old.is_published then
      new.is_published = false;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists books_guard_publish on public.books;
create trigger books_guard_publish before insert or update on public.books
  for each row execute function public.guard_publish();

drop trigger if exists books_touch on public.books;
create trigger books_touch before update on public.books
  for each row execute function public.touch_updated_at();
drop trigger if exists chapters_touch on public.chapters;
create trigger chapters_touch before update on public.chapters
  for each row execute function public.touch_updated_at();
drop trigger if exists progress_touch on public.reading_progress;
create trigger progress_touch before update on public.reading_progress
  for each row execute function public.touch_updated_at();

-- ===== 3) الأمان RLS =====
alter table public.books enable row level security;
alter table public.chapters enable row level security;
alter table public.reading_progress enable row level security;
alter table public.app_admins enable row level security;  -- بلا سياسات = مغلق

-- حذف كل السياسات القديمة حتى لا تبقى سياسة مفتوحة
do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies
    where schemaname = 'public'
      and tablename in ('books','chapters','reading_progress','app_admins')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- books
create policy books_select on public.books for select to anon, authenticated
  using (is_published or owner_id = auth.uid() or public.is_admin());
create policy books_insert on public.books for insert to authenticated
  with check (owner_id = auth.uid() or public.is_admin());
create policy books_update on public.books for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());
create policy books_delete on public.books for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- chapters
create policy chapters_select on public.chapters for select to anon, authenticated
  using (exists (select 1 from public.books b where b.id = book_id
    and ((b.is_published and chapters.is_published)
         or b.owner_id = auth.uid() or public.is_admin())));
create policy chapters_insert on public.chapters for insert to authenticated
  with check (exists (select 1 from public.books b where b.id = book_id
    and (b.owner_id = auth.uid() or public.is_admin())));
create policy chapters_update on public.chapters for update to authenticated
  using (exists (select 1 from public.books b where b.id = book_id
    and (b.owner_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.books b where b.id = book_id
    and (b.owner_id = auth.uid() or public.is_admin())));
create policy chapters_delete on public.chapters for delete to authenticated
  using (exists (select 1 from public.books b where b.id = book_id
    and (b.owner_id = auth.uid() or public.is_admin())));

-- reading_progress: كل مستخدم يرى بياناته فقط
create policy progress_own on public.reading_progress for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid()
    and exists (select 1 from public.books b where b.id = book_id));

-- ===== 4) الصلاحيات =====
grant usage on schema public to anon, authenticated, service_role;
grant select on public.books, public.chapters to anon;
grant select, insert, update, delete
  on public.books, public.chapters, public.reading_progress to authenticated;
grant all on public.books, public.chapters, public.reading_progress, public.app_admins to service_role;
revoke all on public.app_admins from anon, authenticated;

commit;

-- ===== 5) اجعل نفسك مديرا =====
-- بعد إنشاء حسابك في التطبيق (أو Authentication > Users) شغل هذا السطر وحده:
-- insert into public.app_admins (user_id)
--   select id from auth.users where email = 'YOUR_EMAIL@gmail.com'
--   on conflict do nothing;
