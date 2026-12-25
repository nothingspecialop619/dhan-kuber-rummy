// Supabase Edge Function: diamond-checkout (BGMI UC-style Cosmetic-Only Currency)
// STRICT COMPLIANCE: Shahi Diamonds unlock ONLY visual cosmetics (card backs,
// table felt, avatars, badges, themes) and Ad-Free Royal Pass.
// Diamonds NEVER convert to Rummy chips, betting credits, or cash/withdrawals.
//
// Configure RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET
// as Supabase Edge Function secrets before enabling live merchant orders.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const COSMETIC_PACKS: Record<string, { priceInr: number; diamonds: number; label: string }> = {
  pack_starter: { priceInr: 49, diamonds: 60, label: '60 Shahi Diamonds (Cosmetic Only)' },
  pack_court: { priceInr: 149, diamonds: 200, label: '200 Shahi Diamonds (Cosmetic Only)' },
  pack_maharaja: { priceInr: 299, diamonds: 450, label: '450 Shahi Diamonds (Cosmetic Only)' },
  pack_emperor: { priceInr: 599, diamonds: 1000, label: '1,000 Shahi Diamonds (Cosmetic Only)' },
};

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Authentication required' }), { status: 401 });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), { status: 401 });
    }

    const { packId } = await req.json();
    const pack = COSMETIC_PACKS[String(packId || '')];
    if (!pack) {
      return new Response(JSON.stringify({ error: 'Invalid cosmetic pack' }), { status: 400 });
    }

    if (!keyId || !keySecret) {
      return new Response(
        JSON.stringify({
          error: 'Merchant payment gateway not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Supabase Secrets.',
          mode: 'unconfigured',
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Create a server-side Razorpay Order (amount in paise)
    const auth = btoa(`${keyId}:${keySecret}`);
    const orderRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: pack.priceInr * 100,
        currency: 'INR',
        receipt: `dkr_${userData.user.id.slice(0, 8)}_${Date.now()}`,
        notes: {
          user_id: userData.user.id,
          pack_id: packId,
          diamonds: String(pack.diamonds),
          purpose: 'cosmetic_only_non_convertible',
        },
      }),
    });

    const orderData = await orderRes.json();
    if (!orderRes.ok) {
      return new Response(JSON.stringify({ error: orderData?.error?.description || 'Gateway error' }), {
        status: 502,
      });
    }

    // IMPORTANT: Never credit diamonds in the browser response.
    // Credit diamonds ONLY inside a verified Razorpay webhook handler that checks
    // HMAC-SHA256(body, RAZORPAY_WEBHOOK_SECRET) == X-Razorpay-Signature.
    return new Response(
      JSON.stringify({
        orderId: orderData.id,
        amount: orderData.amount,
        currency: orderData.currency,
        pack,
        keyId,
      }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), { status: 500 });
  }
});
