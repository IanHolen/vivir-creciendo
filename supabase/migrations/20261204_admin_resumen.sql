-- Métricas del panel de administración (fundadoras, dic-2026).
-- Una sola función, SECURITY DEFINER, que solo responde a admins: así el
-- panel no necesita la clave de servicio ni abrir RLS en las tablas de pagos.
create or replace function public.admin_resumen()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin boolean;
  r jsonb;
begin
  select is_admin into v_admin from public.profiles where id = auth.uid();
  if coalesce(v_admin, false) is not true then
    raise exception 'solo administradores';
  end if;

  select jsonb_build_object(
    'generado', now(),
    'cuentas', jsonb_build_object(
      'total',      (select count(*) from profiles where is_admin is not true),
      'ultimos_30', (select count(*) from profiles where is_admin is not true and created_at >= now() - interval '30 days'),
      'ultimos_7',  (select count(*) from profiles where is_admin is not true and created_at >= now() - interval '7 days'),
      'con_membresia', (select count(*) from profiles where is_admin is not true and membership_id = 4),
      'admins',     (select count(*) from profiles where is_admin is true)
    ),
    'suscripciones', jsonb_build_object(
      'activas_mensual', (select count(*) from subscriptions where status in ('ACTIVE','authorized') and cancel_reason is null and plan = 'mensual'),
      'activas_anual',   (select count(*) from subscriptions where status in ('ACTIVE','authorized') and cancel_reason is null and plan = 'anual'),
      'activas_paypal',  (select count(*) from subscriptions where status in ('ACTIVE','authorized') and cancel_reason is null and provider = 'paypal'),
      'activas_mp',      (select count(*) from subscriptions where status in ('ACTIVE','authorized') and cancel_reason is null and provider = 'mercadopago'),
      'pendientes',      (select count(*) from subscriptions where status in ('APPROVAL_PENDING','APPROVED','pending')),
      'canceladas_30',   (select count(*) from subscriptions where cancel_requested_at >= now() - interval '30 days'),
      'nuevas_30',       (select count(*) from subscriptions where status in ('ACTIVE','authorized') and cancel_reason is null and created_at >= now() - interval '30 days'),
      'mrr_usd',         (select coalesce(sum(case when plan = 'anual' then amount / 12.0 else amount end), 0)
                            from subscriptions where status in ('ACTIVE','authorized') and cancel_reason is null and currency = 'USD'),
      'mrr_ars',         (select coalesce(sum(case when plan = 'anual' then amount / 12.0 else amount end), 0)
                            from subscriptions where status in ('ACTIVE','authorized') and cancel_reason is null and currency = 'ARS')
    ),
    'cobros', jsonb_build_object(
      'total_30', (select coalesce(jsonb_object_agg(currency, total), '{}'::jsonb) from (
                     select currency, sum(amount) total from subscription_payments
                     where status in ('COMPLETED','approved','completed') and coalesce(paid_at, created_at) >= now() - interval '30 days'
                     group by currency) t),
      'total_todo', (select coalesce(jsonb_object_agg(currency, total), '{}'::jsonb) from (
                     select currency, sum(amount) total from subscription_payments
                     where status in ('COMPLETED','approved','completed') group by currency) t),
      'cantidad_30', (select count(*) from subscription_payments
                       where status in ('COMPLETED','approved','completed') and coalesce(paid_at, created_at) >= now() - interval '30 days')
    ),
    'inscripciones', jsonb_build_object(
      'total',      (select count(*) from activity_registrations),
      'ultimos_30', (select count(*) from activity_registrations where created_at >= now() - interval '30 days'),
      'ultimos_7',  (select count(*) from activity_registrations where created_at >= now() - interval '7 days'),
      'personas_distintas_30', (select count(distinct user_id) from activity_registrations where created_at >= now() - interval '30 days'),
      'por_actividad', (select coalesce(jsonb_agg(jsonb_build_object('titulo', a.title, 'total', c.total, 'ultimos_30', c.u30) order by c.total desc), '[]'::jsonb) from (
                          select activity_id, count(*) total, count(*) filter (where created_at >= now() - interval '30 days') u30
                          from activity_registrations group by activity_id) c
                          join activities a on a.id = c.activity_id)
    ),
    'encuestas', jsonb_build_object(
      'enviadas',    (select count(*) from encuestas),
      'respondidas', (select count(*) from encuestas where respondida_at is not null),
      'promedio',    (select round(avg(calificacion)::numeric, 2) from encuestas where calificacion is not null),
      'publicables', (select count(*) from encuestas where respondida_at is not null and permite_publicar is true),
      'publicadas',  (select count(*) from encuestas where voz_id is not null)
    ),
    'correos', (select coalesce(jsonb_object_agg(tipo, total), '{}'::jsonb) from (
                  select tipo, count(*) total from correos_enviados group by tipo) t),
    'ultimas_cuentas', (select coalesce(jsonb_agg(jsonb_build_object('nombre', full_name, 'email', email, 'fecha', created_at, 'miembro', membership_id = 4) order by created_at desc), '[]'::jsonb)
                          from (select full_name, email, created_at, membership_id from profiles where is_admin is not true order by created_at desc limit 10) p)
  ) into r;
  return r;
end;
$$;

revoke all on function public.admin_resumen() from public;
grant execute on function public.admin_resumen() to authenticated;
