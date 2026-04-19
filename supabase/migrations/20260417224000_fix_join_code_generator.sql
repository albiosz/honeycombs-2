create or replace function public.generate_join_code()
returns text
language plpgsql
as $$
declare
  generated_code text;
begin
  loop
    generated_code := upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 6));

    exit when not exists (
      select 1
      from public.lobbies
      where join_code = generated_code
    );
  end loop;

  return generated_code;
end;
$$;
