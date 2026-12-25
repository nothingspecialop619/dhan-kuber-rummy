// Supabase Edge Function: admin-actions
// Role-based administrator endpoint for platform analytics, suspensions & promo management.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const client = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData } = await client.auth.getUser();
  if (!userData?.user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const { data: profile } = await client
    .from('profiles')
    .select('role, is_suspended')
    .eq('id', userData.user.id)
    .single();

  if (!profile || profile.role !== 'admin' || profile.is_suspended) {
    return new Response(JSON.stringify({ error: 'Forbidden: Admin privileges required' }), { status: 403 });
  }

  const body = await req.json();
  if (body.action === 'set_suspension') {
    const { data, error } = await client.rpc('admin_set_suspension', {
      p_target_user_id: body.userId,
      p_suspend: Boolean(body.suspend),
      p_reason: body.reason || null,
    });
    if (error) return new Response(JSON.stringify({ error: error.message }), { status: 400 });
    return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
  }

  return new Response(JSON.stringify({ error: 'Unsupported admin action' }), { status: 400 });
});
