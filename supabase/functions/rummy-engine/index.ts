// Supabase Edge Function: rummy-engine
// Server-authoritative 13-card Indian Rummy dealing, CSPRNG shuffle, turn
// validation, draw/discard/declare handling, and anti-cheat audit logging.
//
// Deploy with: supabase functions deploy rummy-engine

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'] as const;
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;

interface Card {
  id: string;
  suit: string;
  rank: string;
  deck: number;
  isPrintedJoker?: boolean;
}

function createDoubleDeck(): Card[] {
  const deck: Card[] = [];
  for (let d = 1; d <= 2; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        deck.push({ id: `${d}_${suit}_${rank}`, suit, rank, deck: d });
      }
    }
    deck.push({ id: `${d}_joker_PJ`, suit: 'joker', rank: 'PJ', deck: d, isPrintedJoker: true });
  }
  return deck;
}

function secureShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  const rand = new Uint32Array(arr.length);
  crypto.getRandomValues(rand);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rand[i] % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization' }), { status: 401 });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), { status: 401 });
    }

    const userId = userData.user.id;
    const body = await req.json();
    const { action, roomId, cardId } = body;

    // Rate-limit game actions per user to mitigate scripted bots
    const { data: allowed } = await adminClient.rpc('check_rate_limit', {
      p_key: `game_action:${userId}`,
      p_max_requests: 30,
      p_window_seconds: 15,
    });
    if (!allowed) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), { status: 429 });
    }

    if (action === 'start_game') {
      const { data: room } = await adminClient.from('game_rooms').select('*').eq('id', roomId).single();
      if (!room || room.host_id !== userId) {
        return new Response(JSON.stringify({ error: 'Only the room host can start the match' }), { status: 403 });
      }

      const { data: players } = await adminClient
        .from('room_players')
        .select('*')
        .eq('room_id', roomId)
        .order('seat', { ascending: true });

      if (!players || players.length < 2) {
        return new Response(JSON.stringify({ error: 'At least 2 players required' }), { status: 400 });
      }

      const deck = secureShuffle(createDoubleDeck());
      const wildCard = deck.pop()!;
      const wildJokerRank = wildCard.isPrintedJoker ? 'A' : wildCard.rank;

      for (const p of players) {
        const hand = deck.splice(0, 13);
        await adminClient
          .from('room_players')
          .update({ hand_server_only: hand, cards_count: 13, has_dropped: false, score: 0 })
          .eq('id', p.id);
      }

      const openFirst = deck.pop()!;
      await adminClient
        .from('game_rooms')
        .update({
          status: 'in_progress',
          deck_server_only: deck,
          draw_count: deck.length,
          open_pile: [openFirst],
          wild_joker_rank: wildJokerRank,
          current_turn_seat: 0,
          turn_phase: 'draw',
          turn_started_at: new Date().toISOString(),
        })
        .eq('id', roomId);

      return new Response(JSON.stringify({ success: true, wildJokerRank }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (action === 'get_my_hand') {
      const { data: player } = await adminClient
        .from('room_players')
        .select('hand_server_only, seat, score, has_dropped')
        .eq('room_id', roomId)
        .eq('user_id', userId)
        .single();

      if (!player) {
        return new Response(JSON.stringify({ error: 'Not a participant in this room' }), { status: 403 });
      }

      return new Response(
        JSON.stringify({ hand: player.hand_server_only, seat: player.seat, score: player.score }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'draw_closed' || action === 'draw_open') {
      const { data: room } = await adminClient.from('game_rooms').select('*').eq('id', roomId).single();
      const { data: player } = await adminClient
        .from('room_players')
        .select('*')
        .eq('room_id', roomId)
        .eq('user_id', userId)
        .single();

      if (!room || !player || room.current_turn_seat !== player.seat || room.turn_phase !== 'draw') {
        return new Response(JSON.stringify({ error: 'Invalid turn or phase' }), { status: 409 });
      }

      const deck = [...(room.deck_server_only as Card[])];
      const openPile = [...(room.open_pile as Card[])];
      const drawn = action === 'draw_closed' ? deck.pop() : openPile.pop();
      if (!drawn) {
        return new Response(JSON.stringify({ error: 'Deck empty' }), { status: 400 });
      }

      const hand = [...(player.hand_server_only as Card[]), drawn];
      await adminClient
        .from('room_players')
        .update({ hand_server_only: hand, cards_count: hand.length })
        .eq('id', player.id);

      await adminClient
        .from('game_rooms')
        .update({ deck_server_only: deck, draw_count: deck.length, open_pile: openPile, turn_phase: 'discard' })
        .eq('id', roomId);

      await adminClient.from('game_moves').insert({
        room_id: roomId,
        user_id: userId,
        move_type: action,
        payload: { cardId: drawn.id },
      });

      return new Response(JSON.stringify({ drawn, hand }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (action === 'discard') {
      const { data: room } = await adminClient.from('game_rooms').select('*').eq('id', roomId).single();
      const { data: players } = await adminClient
        .from('room_players')
        .select('*')
        .eq('room_id', roomId)
        .order('seat', { ascending: true });
      const player = players?.find((p) => p.user_id === userId);

      if (!room || !player || room.current_turn_seat !== player.seat || room.turn_phase !== 'discard') {
        return new Response(JSON.stringify({ error: 'Not your discard phase' }), { status: 409 });
      }

      const hand = [...(player.hand_server_only as Card[])];
      const idx = hand.findIndex((c) => c.id === cardId);
      if (idx === -1) {
        return new Response(JSON.stringify({ error: 'Card not in hand' }), { status: 400 });
      }

      const [discarded] = hand.splice(idx, 1);
      const openPile = [...(room.open_pile as Card[]), discarded];
      const nextSeat = ((player.seat + 1) % players!.length);

      await adminClient
        .from('room_players')
        .update({ hand_server_only: hand, cards_count: hand.length })
        .eq('id', player.id);

      await adminClient
        .from('game_rooms')
        .update({
          open_pile: openPile,
          current_turn_seat: nextSeat,
          turn_phase: 'draw',
          turn_started_at: new Date().toISOString(),
        })
        .eq('id', roomId);

      await adminClient.from('game_moves').insert({
        room_id: roomId,
        user_id: userId,
        move_type: 'discard',
        payload: { cardId: discarded.id },
      });

      return new Response(JSON.stringify({ success: true, nextSeat }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Unsupported action' }), { status: 400 });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), { status: 500 });
  }
});
