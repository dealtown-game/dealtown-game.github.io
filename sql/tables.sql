-- Столы: список идущих и ждущих партий, к которым можно подсесть. Запускать после sql/lobby.sql и sql/lobby2.sql. Повторный запуск безопасен.
-- Только новая функция чтения: таблицы, права и прежние функции не меняются. Пока её нет, игра показывает лишь столы до старта.
--
-- В список попадает открытая комната (is_public), где ведущий подавал сигнал за последние 45 секунд и есть хотя бы одно открытое место.
-- Число мест, круг и режим ведущий пишет в seats.tb (src/net/tables.js, tableInfo). Содержимому seats не доверяем:
-- числа разбираются только из чисел, чтобы испорченная запись одной комнаты не ломала список остальным.
-- Код закрытой комнаты (С друзьями) сюда не попадает.

create or replace function public.jint(v jsonb) returns int
language sql immutable set search_path = public as $$
  select case when jsonb_typeof(v) = 'number' and (v #>> '{}')::numeric between -1 and 1000000 then trunc((v #>> '{}')::numeric)::int else 0 end
$$;

create or replace function public.list_tables()
returns table(code text, started boolean, men jsonb, bots int, open_seats int, round int, rounds int, blitz boolean, seconds_left int)
language sql security definer set search_path = public stable as $$
  select r.code,
         r.started,
         m.men,
         public.jint(r.s -> 'tb' -> 'b'),
         public.jint(r.s -> 'tb' -> 'o'),
         public.jint(r.s -> 'tb' -> 'r'),
         public.jint(r.s -> 'tb' -> 'l'),
         coalesce(r.s -> 'tb' -> 'z' = 'true'::jsonb, false),
         case when jsonb_typeof(r.s -> 'deadline') = 'number'
              then least(999, greatest(0, ceil((r.s ->> 'deadline')::numeric / 1000.0 - extract(epoch from now()))))::int else 0 end
  from (select x.code, x.started, x.updated_at, x.seats::jsonb as s from public.rooms x
        where x.is_public and x.updated_at > now() - interval '45 seconds') r
  cross join lateral (
    select coalesce(jsonb_agg(jsonb_build_object('n', left(e.v ->> 'name', 18), 'a', public.jint(e.v -> 'avatar')) order by e.i), '[]'::jsonb) as men
    from jsonb_array_elements(case when jsonb_typeof(r.s -> 'list') = 'array' then r.s -> 'list' else '[]'::jsonb end) with ordinality as e(v, i)
    where jsonb_typeof(e.v) = 'object' and jsonb_typeof(e.v -> 'name') = 'string' and coalesce(e.v -> 'rep' <> 'true'::jsonb, true)
  ) m
  where public.jint(r.s -> 'tb' -> 'o') > 0 and jsonb_array_length(m.men) > 0
  order by jsonb_array_length(m.men) desc, r.updated_at desc
  limit 20
$$;

revoke all on function public.jint(jsonb) from public;
revoke all on function public.list_tables() from public;
revoke all on function public.list_tables() from anon;
grant execute on function public.list_tables() to authenticated;
