import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';

function rowOf(data) {
  if (Array.isArray(data)) return data[0] ?? null;
  return data;
}

function matchIdOf(match) {
  return match?.id ?? match?.match_id ?? null;
}

function cardsOf(value) {
  if (!Array.isArray(value)) return [];
  return value.map((card, index) => {
    const rank = String(card.label ?? card.rank ?? card.value ?? '?').toUpperCase();
    const label = ({ ACE: 'A', JACK: 'J', QUEEN: 'Q', KING: 'K' })[rank] ?? rank;
    const suit = card.suit_symbol ?? card.symbol ?? card.suit ?? '✧';
    const numeric = rank === 'A' || rank === 'ACE' ? 11 :
      ['J', 'Q', 'K', 'JACK', 'QUEEN', 'KING'].includes(rank) ? 10 :
      Number(card.value ?? rank);
    return {
      id: String(card.id ?? `${index}-${rank}-${suit}`),
      label,
      value: Number.isFinite(numeric) ? numeric : 0,
      suit,
      color: card.color ?? (['♥', '♦'].includes(suit) ? 'rose' : 'lilac')
    };
  });
}

function score(cards) {
  let total = cards.reduce((sum, card) => sum + card.value, 0);
  let aces = cards.filter(card => card.label === 'A').length;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return total;
}

function PlayingCard({ card, hidden = false }) {
  if (hidden) {
    return (
      <div className="bo-card bo-card-back" style={{
        background: "linear-gradient(145deg, #573d57, #302238)",
        border: "2px solid #c58eae",
        borderRadius: "9px",
        display: "grid",
        placeItems: "center",
        color: "#eee0ec",
        fontSize: "27px"
      }}>
        ✧
      </div>
    );
  }

  return (
    <div className={`bo-card bo-card-${card.color}`}>
      <div className="bo-card-corner">
        <strong>{card.label}</strong>
        <span>{card.suit}</span>
      </div>
      <div className="bo-card-center">{card.suit}</div>
      <div className="bo-card-corner bo-card-corner-bottom">
        <strong>{card.label}</strong>
        <span>{card.suit}</span>
      </div>
    </div>
  );
}

export default function BlackOrbitPVP({ bet, balance, onBack, onBalanceUpdate }) {
  const [userId, setUserId] = useState(null);
  const [matches, setMatches] = useState([]);
  const [match, setMatch] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const matchRef = useRef(null);

  useEffect(() => {
    matchRef.current = match;
  }, [match]);

  const getUser = useCallback(async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    const id = data.user?.id ?? null;
    setUserId(id);
    return id;
  }, []);

  const loadMatches = useCallback(async () => {
    const { data, error } = await supabase.rpc('blackorbit_pvp_list_matches');
    if (error) throw error;
    const value = Array.isArray(data) ? data : data?.matches ?? [];
    const list = Array.isArray(value) ? value : [];
    setMatches(list);
    return list;
  }, []);

  const loadMatch = useCallback(async id => {
    if (!id) return null;
    const { data, error } = await supabase.rpc('blackorbit_pvp_get_match', {
      p_match_id: id
    });
    if (error) throw error;
    const value = rowOf(data);
    const next = value?.match ?? value;
    if (next) setMatch(next);
    return next;
  }, []);

  const syncLobby = useCallback(async () => {
    const list = await loadMatches();
    const current = matchRef.current;
    if (current) {
      const currentId = matchIdOf(current);
      const updated = await loadMatch(currentId);
      if (updated?.status === 'playing' || updated?.status === 'finished') return;
    }

    // После присоединения второго игрока оба участника автоматически
    // переходят из лобби в одну и ту же активную игру.
    const active = list.find(item =>
      item.status === 'playing' &&
      (item.host_id === userId || item.guest_id === userId)
    );
    if (active) {
      await loadMatch(matchIdOf(active));
    }
  }, [loadMatches, loadMatch, userId]);

  const refresh = useCallback(async () => {
    setError('');
    try {
      await syncLobby();
    } catch (e) {
      setError(e.message || 'Could not refresh tables');
    }
  }, [syncLobby]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const id = await getUser();
        const { data, error } = await supabase.rpc('blackorbit_pvp_list_matches');
        if (error) throw error;
        const value = Array.isArray(data) ? data : data?.matches ?? [];
        const list = Array.isArray(value) ? value : [];
        if (!alive) return;
        setMatches(list);

        const active = list.find(item =>
          item.status === 'playing' &&
          (item.host_id === id || item.guest_id === id)
        );
        if (active) await loadMatch(matchIdOf(active));
      } catch (e) {
        if (alive) setError(e.message || 'Could not load tables');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [getUser, loadMatch]);

  useEffect(() => {
    const channel = supabase
      .channel('blackorbit-pvp-lobby')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'blackorbit_pvp_matches'
      }, () => {
        syncLobby().catch(e => setError(e.message || 'Could not update lobby'));
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [syncLobby]);

  useEffect(() => {
    const id = matchIdOf(match);
    if (!id) return;
    const channel = supabase
      .channel(`blackorbit-pvp-${id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'blackorbit_pvp_matches',
        filter: `id=eq.${id}`
      }, () => {
        loadMatch(id).catch(e => setError(e.message || 'Could not update match'));
        loadMatches().catch(() => {});
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [match, loadMatch, loadMatches]);

  const run = async (name, args, after) => {
    if (busy) return null;
    setBusy(true);
    setError('');
    try {
      const { data, error } = await supabase.rpc(name, args);
      if (error) throw error;
      const result = rowOf(data);
      if (after) await after(result);
      await loadMatches();
      onBalanceUpdate?.();
      return result;
    } catch (e) {
      setError(e.message || 'Something went wrong');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const createMatch = async () => {
    if (!Number.isInteger(Number(bet)) || bet < 1 || bet > 100) {
      setError('Choose a bet between 1 and 100');
      return;
    }
    if (balance !== null && balance < bet) {
      setError('Not enough stars');
      return;
    }

    // Создаём стол, но остаёмся в списке. Собственный стол виден
    // в лобби и может быть отменён до присоединения соперника.
    await run('blackorbit_pvp_create_match', { p_bet: Number(bet) });
  };

  const joinMatch = async id => {
    await run('blackorbit_pvp_join_match', { p_match_id: id }, async () => {
      await loadMatch(id);
    });
  };

  const playAction = async action => {
    const id = matchIdOf(match);
    if (!id) return;
    await run(`blackorbit_pvp_${action}`, { p_match_id: id }, async () => {
      await loadMatch(id);
    });
  };

  const cancelMatch = async id => {
    if (!id) return;
    const result = await run('blackorbit_pvp_cancel_match', { p_match_id: id });
    if (result !== null) {
      setMatches(current => current.filter(item => matchIdOf(item) !== id));
      await loadMatches();
    }
  };

  const isHost = match?.host_id === userId;
  const myCards = cardsOf(isHost ? match?.host_cards : match?.guest_cards);
  const opponentCards = cardsOf(isHost ? match?.guest_cards : match?.host_cards);
  const myStood = Boolean(isHost ? match?.host_stood : match?.guest_stood);
  const opponentStood = Boolean(isHost ? match?.guest_stood : match?.host_stood);
  const myTurn = match?.current_turn_user_id === userId;
  const finished = match?.status === 'finished';
  const waiting = match?.status === 'waiting';

  const resultText = finished
    ? match.winner_id === userId
      ? 'VICTORY'
      : match.winner_id
        ? 'DEFEAT'
        : 'DRAW'
    : '';

  return (
    <main className="bo-owner-screen bo-pvp-screen">
      <div className="bo-owner-emblem">✧</div>
      <div className="bo-eyebrow">A PRIVATE TABLE</div>
      <h2>play with person</h2>
      <p>One table. Two players. One winner.</p>

      {error && <div className="bo-error bo-pvp-error">{error}</div>}

      {!match && (
        <>
          <div className="bo-owner-bet">
            <span>YOUR SELECTED BET</span>
            <strong>{Number(bet).toLocaleString()} ✧</strong>
            <span>Both players pay the same bet</span>
          </div>

          <button
            type="button"
            className="bo-primary-button"
            onClick={createMatch}
            disabled={busy || loading}
          >
            {busy ? 'CREATING...' : 'CREATE A TABLE'}
          </button>

          <div className="bo-pvp-list-heading">
            <span>OPEN TABLES</span>
            <button type="button" onClick={refresh} disabled={busy}>↻</button>
          </div>

          {loading ? (
            <p>Loading tables...</p>
          ) : matches.filter(item => item.status === 'waiting').length === 0 ? (
            <p>No open tables right now.</p>
          ) : (
            <div className="bo-pvp-list">
              {matches.filter(item => item.status === 'waiting').map((item, index) => {
                const id = matchIdOf(item);
                const own = item.host_id === userId || item.is_own === true;
                return (
                  <div className="bo-pvp-list-item" key={id ?? index}>
                    <div>
                      <strong>{Number(item.bet).toLocaleString()} ✧</strong>
                      <small>{own ? 'YOUR TABLE · WAITING' : 'HOST TABLE'}</small>
                    </div>
                    {own ? (
                      <button
                        type="button"
                        className="bo-pvp-join"
                        disabled={busy}
                        onClick={() => cancelMatch(id)}
                      >
                        CANCEL
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="bo-pvp-join"
                        disabled={busy || Number(balance) < Number(item.bet)}
                        onClick={() => joinMatch(id)}
                      >
                        JOIN
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {match && (
        <div className="bo-pvp-match">
          <div className="bo-pvp-match-top">
            <span>TABLE BET</span>
            <strong>{Number(match.bet).toLocaleString()} ✧ EACH</strong>
          </div>

          {waiting && (
            <>
              <div className="bo-pvp-waiting-symbol">✧</div>
              <h3>waiting for opponent</h3>
              <p>Your seat is reserved. Another player can join this table.</p>
              <button type="button" className="bo-primary-button" onClick={refresh} disabled={busy}>
                REFRESH TABLE
              </button>
              {isHost && (
                <button type="button" className="bo-text-button" onClick={() => {
                  setMatch(null);
                  cancelMatch(matchIdOf(match));
                }} disabled={busy}>
                  CANCEL TABLE
                </button>
              )}
            </>
          )}

          {match.status === 'playing' && (
            <>
              <section className="bo-pvp-hand">
                <div className="bo-pvp-hand-label">
                  <span>OPPONENT</span>
                  <strong>{opponentStood ? 'STAND' : 'HIDDEN'}</strong>
                </div>
                <div className="bo-pvp-cards">
                  {opponentCards.map(card => <PlayingCard key={card.id} card={card} hidden />)}
                </div>
              </section>

              <div className="bo-table-divider">
                <span>✧</span><i /><span>VS</span><i /><span>✧</span>
              </div>

              <section className="bo-pvp-hand">
                <div className="bo-pvp-hand-label">
                  <span>YOU</span>
                  <strong>{score(myCards)} {myStood ? '· STAND' : ''}</strong>
                </div>
                <div className="bo-pvp-cards">
                  {myCards.map(card => <PlayingCard key={card.id} card={card} />)}
                </div>
              </section>

              <div className="bo-pvp-turn">
                {myStood ? 'YOU HAVE STOOD' : myTurn ? 'YOUR TURN' : 'OPPONENT’S TURN'}
              </div>

              {myTurn && !myStood && (
                <div className="bo-actions">
                  <button type="button" className="bo-hit" onClick={() => playAction('hit')} disabled={busy}>
                    HIT <span>✧</span>
                  </button>
                  <button type="button" className="bo-stand" onClick={() => playAction('stand')} disabled={busy}>
                    STAND <span>Ⅱ</span>
                  </button>
                </div>
              )}
              {busy && <p>PLEASE WAIT...</p>}
            </>
          )}

          {finished && (
            <div className="bo-pvp-finished">
              <div className="bo-result-symbol">✧</div>
              <div className="bo-result-title">{resultText}</div>
              <p>
                {match.result === 'draw'
                  ? 'Both bets have been returned.'
                  : match.winner_id === userId
                    ? 'You won both bets.'
                    : 'The opponent won this table.'}
              </p>
              <div className="bo-result-score">
                {score(cardsOf(match.host_cards))}<span>·</span>{score(cardsOf(match.guest_cards))}
              </div>
              <button type="button" className="bo-primary-button" onClick={() => {
                setMatch(null);
                loadMatches().catch(() => {});
                onBalanceUpdate?.();
              }}>
                BACK TO TABLES
              </button>
            </div>
          )}
        </div>
      )}

      <button type="button" className="bo-primary-button bo-pvp-back" onClick={onBack} disabled={busy}>
        BACK TO BLACKORBIT
      </button>
    </main>
  );
}
