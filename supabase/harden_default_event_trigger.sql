-- The new Supabase project included this event-trigger function in public.
-- It does not need to be callable by browser clients.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

