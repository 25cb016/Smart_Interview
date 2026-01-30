-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Interviews Table
create table interviews (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  role text not null,
  experience_level text not null,
  status text check (status in ('active', 'completed')) default 'active',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Questions Table
create table questions (
  id uuid default uuid_generate_v4() primary key,
  interview_id uuid references interviews(id) on delete cascade not null,
  question_text text not null,
  question_order int not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Answers Table
create table answers (
  id uuid default uuid_generate_v4() primary key,
  question_id uuid references questions(id) on delete cascade not null,
  user_answer text,
  ai_feedback text,
  score int,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Row Level Security (RLS)
alter table interviews enable row level security;
alter table questions enable row level security;
alter table answers enable row level security;

-- Policies for Interviews
create policy "Users can view their own interviews"
  on interviews for select
  using (auth.uid() = user_id);

create policy "Users can insert their own interviews"
  on interviews for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own interviews"
  on interviews for update
  using (auth.uid() = user_id);

-- Policies for Questions (linked via interview_id)
-- We need to check if the user owes the interview the question belongs to
create policy "Users can view questions for their interviews"
  on questions for select
  using (
    exists (
      select 1 from interviews
      where interviews.id = questions.interview_id
      and interviews.user_id = auth.uid()
    )
  );

create policy "Users can insert questions for their interviews"
  on questions for insert
  with check (
    exists (
      select 1 from interviews
      where interviews.id = questions.interview_id
      and interviews.user_id = auth.uid()
    )
  );

-- Policies for Answers (linked via question_id -> interview_id)
create policy "Users can view answers for their interviews"
  on answers for select
  using (
    exists (
      select 1 from questions
      join interviews on questions.interview_id = interviews.id
      where questions.id = answers.question_id
      and interviews.user_id = auth.uid()
    )
  );

create policy "Users can insert answers for their interviews"
  on answers for insert
  with check (
    exists (
      select 1 from questions
      join interviews on questions.interview_id = interviews.id
      where questions.id = answers.question_id
      and interviews.user_id = auth.uid()
    )
  );

create policy "Users can update answers for their interviews"
  on answers for update
  using (
    exists (
      select 1 from questions
      join interviews on questions.interview_id = interviews.id
      where questions.id = answers.question_id
      and interviews.user_id = auth.uid()
    )
  );
