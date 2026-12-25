import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Play,
  Users,
  Lock,
  Plus,
  Copy,
  Search,
  Crown,
  Sparkles,
  LogIn,
  ShieldCheck,
  Flame,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { AVATAR_STYLES } from '../lib/mockData';
import { AdBanner } from '../components/AdBanner';
import { AD_SLOTS } from '../lib/monetization';

export function LobbyPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { store, createRoom, joinRoomByCode, pushToast } = useStore();

  const [tab, setTab] = useState(searchParams.get('tab') === 'private' ? 'private' : 'play');
  const [practicePlayers, setPracticePlayers] = useState(3); // 1 human + 2 AI
  const [difficulty, setDifficulty] = useState('royal');

  // Create room form
  const [roomName, setRoomName] = useState('');
  const [roomMax, setRoomMax] = useState(4);
  const [roomMode, setRoomMode] = useState('private_room');
  const [createdRoom, setCreatedRoom] = useState(null);

  // Join by code
  const [joinCode, setJoinCode] = useState('');
  const [joinErr, setJoinErr] = useState('');

  const launchPractice = (customPlayersCount = practicePlayers, customDiff = difficulty, roomLabel = 'Royal Practice Table', roomCode = null) => {
    navigate('/play', {
      state: {
        mode: roomCode ? 'multiplayer_room' : 'practice_ai',
        roomName: roomLabel,
        roomCode,
        totalPlayers: customPlayersCount,
        difficulty: customDiff,
      },
    });
  };

  const handleCreateRoom = (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth', { state: { from: '/lobby?tab=private' } });
      return;
    }
    const res = createRoom({
      name: roomName || `${user.displayName}'s Royal Court`,
      mode: roomMode,
      maxPlayers: roomMax,
      difficulty,
    });
    if (res.room) {
      setCreatedRoom(res.room);
      setRoomName('');
    }
  };

  const handleJoinCode = (e) => {
    e.preventDefault();
    setJoinErr('');
    if (!user) {
      navigate('/auth', { state: { from: '/lobby' } });
      return;
    }
    const res = joinRoomByCode(joinCode);
    if (res.error) {
      setJoinErr(res.error);
    } else {
      pushToast(`Joined ${res.room.name}!`, 'emerald');
      launchPractice(Math.max(2, res.room.maxPlayers), res.room.difficulty || 'royal', res.room.name, res.room.roomCode);
    }
  };

  const copyCode = (code) => {
    navigator.clipboard?.writeText(code);
    pushToast(`Room code ${code} copied!`, 'gold');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-gold">
            Free-to-Play Entertainment Rooms
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold gold-text">
            Royal Rummy Lobby
          </h1>
          <p className="text-xs sm:text-sm text-[#BEB5CA] mt-1">
            Practice instantly against royal AI opponents or create a private room with friends.
          </p>
        </div>

        <div className="flex rounded-xl border border-gold/25 bg-royal-surface p-1 self-start">
          {[
            { id: 'play', label: 'Quick Play' },
            { id: 'public', label: 'Public Rooms' },
            { id: 'private', label: 'Private Room' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === item.id ? 'bg-gold/20 text-gold-light border border-gold/35' : 'text-[#A89EB5]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Quick Practice + Quick Matchmaking */}
      {tab === 'play' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 royal-card card-shimmer p-6 sm:p-8 border-gold/35 bg-gradient-to-br from-emerald-deep/45 via-royal-surface to-imperial-purple/30 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-glow/40 bg-emerald-deep/70 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-glow">
                  <Sparkles className="w-3 h-3" /> Instant 13-Card Match
                </span>
                <h2 className="font-display text-2xl font-bold text-[#F5EFE0] mt-2">
                  Practice vs Royal AI
                </h2>
                <p className="text-xs text-[#CFC6DA] mt-1">
                  Full double-deck Indian Rummy rules with wild jokers, smart auto-sort, and real-time sequence validation.
                </p>
              </div>
              <Crown className="w-10 h-10 text-gold shrink-0 hidden sm:block" />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gold-light mb-2">Table Size</label>
                <div className="flex gap-2">
                  {[2, 3, 4].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setPracticePlayers(cnt)}
                      className={`flex-1 rounded-xl border py-2.5 text-xs font-bold transition ${
                        practicePlayers === cnt
                          ? 'border-gold bg-gold/20 text-gold-light'
                          : 'border-royal-border bg-royal-obsidian text-[#B8AFC4]'
                      }`}
                    >
                      {cnt} Players
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gold-light mb-2">AI Skill Level</label>
                <div className="flex gap-2">
                  {[
                    { id: 'beginner', label: 'Beginner' },
                    { id: 'royal', label: 'Royal' },
                    { id: 'master', label: 'Master' },
                  ].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDifficulty(d.id)}
                      className={`flex-1 rounded-xl border py-2.5 text-xs font-bold transition ${
                        difficulty === d.id
                          ? 'border-emerald-glow bg-emerald-deep/70 text-emerald-glow'
                          : 'border-royal-border bg-royal-obsidian text-[#B8AFC4]'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => launchPractice(practicePlayers, difficulty)}
                className="btn-gold px-8 py-3.5 text-sm"
              >
                <Play className="w-4 h-4 fill-current" /> Start Match Now
              </button>
              <span className="text-[11px] text-[#A89EB5] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-glow" /> Win reward: +500 Free Virtual Pts
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 royal-card p-6 space-y-5">
            <div>
              <h3 className="font-display text-lg font-bold text-[#F5EFE0] flex items-center gap-2">
                <Search className="w-4 h-4 text-gold" /> Join With Room Code
              </h3>
              <p className="text-xs text-[#A89EB5] mt-1">
                Have a 6-character invitation code from a friend? Enter it below.
              </p>
            </div>
            <form onSubmit={handleJoinCode} className="space-y-3">
              <input
                type="text"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g. JAIPUR"
                className="royal-input uppercase tracking-[0.25em] text-center font-display text-lg"
              />
              {joinErr && <div className="text-xs text-red-300">{joinErr}</div>}
              <button type="submit" className="btn-emerald w-full py-2.5 text-sm">
                <LogIn className="w-4 h-4" /> Join Room
              </button>
            </form>

            <div className="ornate-divider" />
            <div className="rounded-xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 to-imperial-purple/25 p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-gold">Game #2 • Arcade</div>
                <div className="font-display text-sm font-bold text-[#F5EFE0] flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-400" /> Kuber Jetpack Dash
                </div>
              </div>
              <Link to="/jetpack" className="btn-gold px-3.5 py-2 text-xs shrink-0">
                Fly Now
              </Link>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#A89EB5]">Want to host your own table?</span>
              <button type="button" onClick={() => setTab('private')} className="text-gold font-semibold hover:underline">
                Create Room →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Public Practice Rooms */}
      {tab === 'public' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {store.rooms.map((room) => (
            <div key={room.id} className="royal-card p-5 space-y-4 flex flex-col justify-between hover:border-gold/45 transition">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded-md border border-gold/30 bg-gold/10 px-2 py-0.5 text-[10px] font-bold tracking-widest text-gold-light">
                    {room.roomCode}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase text-emerald-glow">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-glow animate-pulse" />
                    {room.status}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#F5EFE0]">{room.name}</h3>
                  <p className="text-[11px] text-[#A89EB5]">
                    Host: {room.hostName} • {room.difficulty} • {room.mode === 'private_room' ? 'Private' : 'Public Practice'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {room.players.map((p) => {
                    const av = AVATAR_STYLES[p.avatarId] || AVATAR_STYLES.royal_king;
                    return (
                      <span
                        key={p.id}
                        title={p.displayName}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${av.bg} border border-gold/30 text-sm`}
                      >
                        {av.emoji}
                      </span>
                    );
                  })}
                  <span className="text-xs text-[#A89EB5] ml-1">
                    {room.players.length}/{room.maxPlayers} seated
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => launchPractice(room.maxPlayers, room.difficulty || 'royal', room.name, room.roomCode)}
                className="btn-gold w-full text-xs py-2.5"
              >
                <Users className="w-3.5 h-3.5" /> Sit & Play Free
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Create Private Room */}
      {tab === 'private' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleCreateRoom} className="lg:col-span-6 royal-card p-6 space-y-4">
            <h2 className="font-display text-xl font-bold gold-text flex items-center gap-2">
              <Lock className="w-5 h-5 text-gold" /> Create a New Room
            </h2>
            <div>
              <label className="block text-xs text-[#B8AFC4] mb-1">Room Name</label>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Diwali Royal Evening"
                className="royal-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#B8AFC4] mb-1">Room Visibility</label>
                <select value={roomMode} onChange={(e) => setRoomMode(e.target.value)} className="royal-input">
                  <option value="private_room">Private (Invite Code)</option>
                  <option value="public_practice">Public Practice</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#B8AFC4] mb-1">Max Players</label>
                <select value={roomMax} onChange={(e) => setRoomMax(Number(e.target.value))} className="royal-input">
                  <option value={2}>2 Players</option>
                  <option value={3}>3 Players</option>
                  <option value={4}>4 Players</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn-gold w-full py-3 text-sm">
              <Plus className="w-4 h-4" /> Create Royal Room
            </button>
          </form>

          <div className="lg:col-span-6 royal-card p-6 flex flex-col justify-center items-center text-center space-y-4">
            {createdRoom ? (
              <>
                <span className="text-xs uppercase tracking-widest text-emerald-glow font-bold">Room Ready!</span>
                <h3 className="font-display text-xl font-bold text-[#F5EFE0]">{createdRoom.name}</h3>
                <div className="flex items-center gap-3 rounded-2xl border-2 border-gold/60 bg-royal-obsidian px-6 py-4">
                  <span className="font-display text-3xl font-extrabold tracking-[0.2em] gold-text">
                    {createdRoom.roomCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyCode(createdRoom.roomCode)}
                    className="rounded-lg border border-gold/40 p-2 text-gold hover:bg-gold/15"
                    aria-label="Copy room code"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-[#A89EB5] max-w-xs">
                  Share this code with friends to join your table. Real-time room updates sync across open browser tabs (and globally with Supabase Realtime).
                </p>
                <button
                  type="button"
                  onClick={() =>
                    launchPractice(createdRoom.maxPlayers, createdRoom.difficulty, createdRoom.name, createdRoom.roomCode)
                  }
                  className="btn-emerald px-7 py-3 text-sm"
                >
                  <Play className="w-4 h-4 fill-current" /> Launch Table Now
                </button>
              </>
            ) : (
              <div className="space-y-2 text-[#A89EB5]">
                <Users className="w-12 h-12 mx-auto text-gold/40" />
                <div className="text-sm font-semibold text-[#CFC6DA]">No room created yet</div>
                <p className="text-xs max-w-xs">
                  Fill in the details on the left to generate a private 6-character invitation code.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Non-intrusive Lobby Sponsor Slot */}
      <AdBanner slot={AD_SLOTS.lobbyBanner} />
    </div>
  );
}
