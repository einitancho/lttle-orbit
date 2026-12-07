
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import './BlackOrbit.css';
import BlackOrbitPVP from './BlackOrbitPVP';

const SUITS = [
  { symbol: '༄', name: 'stardust', color: 'lilac' },
  { symbol: '⁕', name: 'orbit', color: 'rose' },
  { symbol: '◌', name: 'moon', color: 'lilac' },
  { symbol: '☆', name: 'spark', color: 'rose' },
];

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function normalizeCard(card, index = 0) {
  if (!card) return null;

  const rawRank = String(card.label ?? card.rank ?? card.value ?? '?');
  const rank = rawRank.toUpperCase();
  const suitValue = String(card.suit ?? '').toLowerCase();

  const suitIndex = Math.abs(
    [...suitValue].reduce((sum, char) => sum + char.charCodeAt(0), 0)
  ) % SUITS.length;

  const suit = SUITS.find(item =>
    suitValue.includes(item.name)
  ) || SUITS[suitIndex];

  const numericValue =
    rank === 'A' || rank === 'ACE' ? 11 :
    ['J', 'Q', 'K', 'JACK', 'QUEEN', 'KING'].includes(rank) ? 10 :
    Number(card.value ?? rank);

  const label =
    rank === 'ACE' ? 'A' :
    rank === 'JACK' ? 'J' :
    rank === 'QUEEN' ? 'Q' :
    rank === 'KING' ? 'K' : rank;

  return {
    id: String(card.id ?? `${index}-${rank}-${suitValue}`),
    label,
    value: Number.isFinite(numericValue) ? numericValue : 0,
    suit: card.suit_symbol ?? card.symbol ?? suit.symbol,
    color: card.color ?? suit.color,
  };
}

function normalizeCards(cards) {
  if (!Array.isArray(cards)) return [];
  return cards.map((card, index) => normalizeCard(card, index)).filter(Boolean);
}

function getScore(cards) {
  let score = cards.reduce((sum, card) => sum + card.value, 0);
  let aces = cards.filter(card => card.label === 'A').length;

  while (score > 21 && aces > 0) {
    score -= 10;
    aces--;
  }

  return score;
}

function Card({ card, hidden = false }) {
  if (hidden || !card) {
    return (
      <div className="bo-card bo-card-hidden">
        <span className="bo-card-orbit">☆</span>
        <span className="bo-card-orbit small">◌</span>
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

function FlipCard({ card, revealed = false }) {
  return (
    <div className="bo-flip-wrap">
      <div
        className="bo-flip-inner"
        style={{
          transform: revealed ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        <div className="bo-flip-face bo-flip-back">
          <Card hidden />
        </div>

        <div className="bo-flip-face bo-flip-front">
          <Card card={card} />
        </div>
      </div>
    </div>
  );
}

function AnimatedHand({ cards, hideSecond = false, revealSecond = false }) {
  const [sliding, setSliding] = useState(false);
  const previousCards = useRef(cards);
  const timer = useRef(null);

  useEffect(() => {
    const previous = previousCards.current;
    previousCards.current = cards;

    if (timer.current) clearTimeout(timer.current);

    if (cards.length > previous.length) {
      setSliding(true);
      timer.current = setTimeout(() => {
        setSliding(false);
        timer.current = null;
      }, 440);
    } else {
      setSliding(false);
    }

    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
    };
  }, [cards]);

  return (
    <>
      <style>{`
        .black-orbit .bo-flip-wrap {
          width: 63px;
          height: 92px;
          flex: 0 0 63px;
          perspective: 700px;
        }

        .black-orbit .bo-flip-inner {
          position: relative;
          width: 100%;
          height: 100%;
          transform-style: preserve-3d;
          transition: transform 650ms cubic-bezier(.2,.75,.25,1);
        }

        .black-orbit .bo-flip-face {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }

        .black-orbit .bo-flip-front {
          transform: rotateY(180deg);
        }

        .black-orbit .bo-hand-window {
          width: 132px;
          height: 92px;
          overflow: hidden;
          flex: 0 0 132px;
          position: relative;
        }

        .black-orbit .bo-hand-window-track {
          display: flex;
          flex-direction: row;
          flex-wrap: nowrap;
          justify-content: flex-start;
          align-items: center;
          gap: 6px;
          width: max-content;
          height: 100%;
        }

        .black-orbit .bo-hand-window-track.bo-window-sliding {
          animation: bo-hand-draw 440ms cubic-bezier(.2,.75,.25,1) both;
        }

        @keyframes bo-hand-draw {
          from { transform: translateX(69px); }
          to { transform: translateX(0); }
        }

        .black-orbit .bo-hand-window-track .bo-hand-item {
          flex: 0 0 auto;
          animation: bo-card-appear 440ms ease both;
        }

        @media(max-width:600px) {
          .black-orbit .bo-flip-wrap {
            width: 56px;
            height: 83px;
            flex-basis: 56px;
          }

          .black-orbit .bo-hand-window {
            width: 118px;
            height: 83px;
            flex-basis: 118px;
          }

          @keyframes bo-hand-draw {
            from { transform: translateX(62px); }
            to { transform: translateX(0); }
          }
        }
      `}</style>

      <div className="bo-hand-window">
        <div className={`bo-hand-window-track ${sliding ? 'bo-window-sliding' : ''}`}>
          {cards.slice(-2).map((card) => {
            const originalIndex = cards.findIndex(item => item.id === card.id);

            return (
              <div className="bo-hand-item" key={card.id}>
                {hideSecond && originalIndex === 1 ? (
                  <FlipCard card={card} revealed={revealSecond} />
                ) : (
                  <Card card={card} />
                )}
              </div>
            );
          })}

          {hideSecond && cards.length < 2 && (
            <div className="bo-hand-item">
              <FlipCard card={null} revealed={false} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
function getRpcRow(data) {
  if (Array.isArray(data)) return data[0] ?? null;
  return data;
}

export default function BlackOrbit({ onHome, onBalanceUpdate }) {
  const [balance, setBalance] = useState(null);
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [balanceError, setBalanceError] = useState('');

  const [bet, setBet] = useState(10);
  const [mode, setMode] = useState('home');

  const [roundId, setRoundId] = useState(null);
  const [playerCards, setPlayerCards] = useState([]);
  const [dealerCards, setDealerCards] = useState([]);

  const [gameStatus, setGameStatus] = useState('idle');
  const [result, setResult] = useState(null);
  const [dealerRevealed, setDealerRevealed] = useState(false);
  const [profit, setProfit] = useState(0);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const loadBalance = useCallback(async () => {
    setBalanceLoading(true);
    setBalanceError('');

    try {
      const { data, error } = await supabase.rpc('get_star_balance');
      if (error) throw error;

      let value = Array.isArray(data) ? data[0] : data;

      if (value && typeof value === 'object') {
        value =
          value.balance ??
          value.star_balance ??
          value.get_star_balance ??
          value.total ??
          value.new_balance;
      }

      const parsed = Number(value);
      if (!Number.isFinite(parsed)) {
        throw new Error('Balance unavailable');
      }

      setBalance(parsed);
    } catch (error) {
      console.error('BlackOrbit balance error:', error);
      setBalanceError('Balance unavailable');
      setBalance(null);
    } finally {
      setBalanceLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBalance();
  }, [loadBalance]);

  const resetGame = () => {
    setRoundId(null);
    setPlayerCards([]);
    setDealerCards([]);
    setGameStatus('idle');
    setResult(null);
    setDealerRevealed(false);
    setProfit(0);
    setMessage('');
    setBusy(false);
  };

  const showResult = (outcome, player, dealer, earnedProfit) => {
    setPlayerCards(player);
    setDealerCards(dealer);
    setDealerRevealed(true);
    setGameStatus('finished');
    setResult(outcome);
    setProfit(earnedProfit);
    setMode('result');

    if (outcome === 'win' || outcome === 'blackjack') {
      setMessage('You win');
    } else if (outcome === 'lose') {
      setMessage('You lose');
    } else {
      setMessage('It is a draw');
    }

    loadBalance().finally(() => onBalanceUpdate?.());
  };

  const startBotGame = async () => {
    if (busy) return;

    if (!Number.isInteger(Number(bet)) || bet < 1 || bet > 100) {
      setMessage('Choose a bet between 1 and 100');
      return;
    }

    if (balance !== null && balance < bet) {
      setMessage('Not enough stars');
      return;
    }

    setBusy(true);
    setMessage('');

    try {
      resetGame();
      setBusy(true);

      const { data, error } = await supabase.rpc(
        'blackorbit_start_round',
        { p_bet: Number(bet) }
      );

      if (error) throw error;

      const row = getRpcRow(data);
      if (!row) throw new Error('Could not start round');

      const player = normalizeCards(row.player_cards);
      const dealer = normalizeCards(
        row.dealer_upcard
          ? Array.isArray(row.dealer_upcard)
            ? row.dealer_upcard
            : [row.dealer_upcard]
          : []
      );

      setRoundId(row.round_id);
      setPlayerCards(player);
      setDealerCards(dealer);
      setMode('bot');

      if (row.game_status === 'finished') {
        const outcome = row.result;
        const earned =
          outcome === 'blackjack'
            ? Math.floor(Number(bet) * 2.5) - Number(bet)
            : outcome === 'draw'
              ? 0
              : -Number(bet);

        showResult(outcome, player, dealer, earned);
      } else {
        setGameStatus('playing');
        setDealerRevealed(false);
      }

      await loadBalance();
    } catch (error) {
      console.error('BlackOrbit start error:', error);
      setMessage(
        error.message === 'Not enough stars'
          ? 'Not enough stars'
          : error.message || 'Could not start game'
      );
      await loadBalance();
    } finally {
      setBusy(false);
    }
  };

  const stand = async () => {
    if (!roundId || busy || gameStatus !== 'playing') return;

    setBusy(true);
    setGameStatus('dealer-turn');
    setMessage('');

    try {
      const { data, error } = await supabase.rpc(
        'blackorbit_stand',
        { p_round_id: roundId }
      );

      if (error) throw error;

      const row = getRpcRow(data);
      if (!row) throw new Error('Could not finish round');

      const player = normalizeCards(row.player_cards);
      const dealer = normalizeCards(row.dealer_cards);

      const outcome = row.result;
      const payout = Number(row.payout ?? 0);
      const earned = payout - Number(bet);

      // Сначала открываем вторую карту дилера.
      if (dealer.length >= 2) {
        setDealerCards(dealer.slice(0, 2));
        setDealerRevealed(true);
        await wait(850);
      } else {
        setDealerCards(dealer);
        setDealerRevealed(true);
        await wait(650);
      }

      // Затем показываем каждую следующую карту отдельно.
      for (let i = 2; i < dealer.length; i++) {
        setDealerCards(dealer.slice(0, i + 1));
        await wait(850);
      }

      // Результат появляется только после завершения показа карт.
      showResult(
        outcome,
        player.length ? player : playerCards,
        dealer,
        earned
      );
    } catch (error) {
      console.error('BlackOrbit stand error:', error);
      setMessage(error.message || 'Could not finish round');
      setGameStatus('playing');
      setDealerRevealed(false);
    } finally {
      setBusy(false);
    }
  };

  const hit = async () => {
    if (!roundId || busy || gameStatus !== 'playing') return;

    setBusy(true);
    setMessage('');

    try {
      const { data, error } = await supabase.rpc(
        'blackorbit_hit',
        { p_round_id: roundId }
      );

      if (error) throw error;

      const row = getRpcRow(data);
      if (!row) throw new Error('Could not draw a card');

      const player = normalizeCards(row.player_cards);
      const dealer = normalizeCards(
        row.dealer_upcard
          ? Array.isArray(row.dealer_upcard)
            ? row.dealer_upcard
            : [row.dealer_upcard]
          : dealerCards
      );

      setPlayerCards(player);
      setDealerCards(dealer);

      // Перебор завершает раунд.
      if (row.game_status === 'finished') {
        showResult('lose', player, dealer, -Number(bet));
        return;
      }

      // 21 НЕ завершает раунд автоматически.
      // Игрок сам выбирает HIT или STAND.
      setGameStatus('playing');
    } catch (error) {
      console.error('BlackOrbit hit error:', error);
      setMessage(error.message || 'Could not draw a card');
    } finally {
      setBusy(false);
    }
  };

  const changeBet = value => {
    setBet(Math.max(1, Math.min(100, Math.floor(Number(value) || 1))));
  };

  const returnToHome = () => {
    resetGame();
    setMode('home');
  };

  const resultProfitText =
    profit > 0
      ? '+' + profit.toLocaleString() + ' ✧'
      : profit < 0
        ? '-' + Math.abs(profit).toLocaleString() + ' ✧'
        : '0 ✧';

  return (
    <div className="black-orbit">
      <div className="bo-atmosphere" aria-hidden="true">
        <span>☆</span><span>☆</span><span>☆</span><span>☆</span>
        <span>☆</span><span>☆</span><span>☆</span><span>☆</span>
        <span>☆</span><span>☆</span><span>☆</span><span>☆</span>
      </div>

      <header className="bo-header">
        <button
          type="button"
          className="bo-back-button"
          onClick={mode === 'home' ? onHome : returnToHome}
          aria-label="Back"
        >
          ←
        </button>

        <div className="bo-brand">
          <span className="bo-brand-mark">✧</span>
          <span>O<span>JACK</span></span>
        </div>

        <button
          type="button"
          className="bo-balance-refresh"
          onClick={loadBalance}
          aria-label="Refresh balance"
          title="Refresh balance"
        >
          ↻
        </button>
      </header>

      {mode === 'home' && (
        <main className="bo-main">
          <section className="bo-hero">
            <div className="bo-orbit-emblem">
              <span className="bo-emblem-ring ring-one" />
              <span className="bo-emblem-ring ring-two" />
              <span className="bo-emblem-core">☆</span>
              <span className="bo-emblem-dot">⁕</span>
            </div>
            <div className="bo-eyebrow">A LITTLE GAME OF CHANCE</div>
            <h1>blackorbit</h1>
            <p>Find your orbit. Play your hand.</p>
          </section>

          <section className="bo-wallet">
            <div className="bo-wallet-label">STAR BALANCE</div>
            <div className="bo-wallet-value">
              <span>✧</span>
              {balanceLoading ? '···' : balance === null ? '—' : balance.toLocaleString()}
            </div>
            {balanceError && <div className="bo-error">{balanceError}</div>}
          </section>

          <section className="bo-bet-panel">
            <div className="bo-section-heading">
              <span>YOUR BET</span>
              <span className="bo-muted">✧ STARS</span>
            </div>

            <div className="bo-bet-control">
              <button
                type="button"
                onClick={() => changeBet(bet - 5)}
                aria-label="Decrease bet"
              >
                −
              </button>

              <div className="bo-bet-value">
                <span>✧</span>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={bet}
                  onChange={event => changeBet(event.target.value)}
                />
              </div>

              <button
                type="button"
                onClick={() => changeBet(bet + 5)}
                aria-label="Increase bet"
              >
                +
              </button>
            </div>

            <div className="bo-bet-presets">
              {[10, 25, 50, 100].map(value => (
                <button
                  type="button"
                  key={value}
                  className={bet === value ? 'active' : ''}
                  onClick={() => changeBet(value)}
                >
                  {value}
                </button>
              ))}
            </div>

            <div className="bo-payout">
              <div>
                <span>standard</span>
                <strong>+{bet.toLocaleString()} ✧</strong>
              </div>
              <div>
                <span>Blackjack</span>
                <strong>+{(bet * 1.5).toLocaleString()} ✧</strong>
              </div>
            </div>

            <p className="bo-bet-note">Real stars · Min 1 · Max 100</p>
          </section>

          <section className="bo-mode-section">
            <div className="bo-section-heading">
              <span>CHOOSE YOUR TABLE</span>
              <span className="bo-muted">02 MODES</span>
            </div>

            <button
              type="button"
              className="bo-mode-card"
              onClick={startBotGame}
              disabled={busy || balanceLoading || balance === null}
            >
              <span className="bo-mode-icon">◉</span>
              <span className="bo-mode-copy">
                <strong>{busy ? 'starting...' : 'play with bot'}</strong>
              </span>
              <span className="bo-mode-arrow">↗</span>
            </button>

            <button
              type="button"
              className="bo-mode-card"
              onClick={() => setMode('owner')}
            >
              <span className="bo-mode-icon">◌</span>
              <span className="bo-mode-copy">
                <strong>play with person</strong>
              </span>
              <span className="bo-mode-arrow">↗</span>
            </button>

            {message && <div className="bo-error">{message}</div>}
          </section>
        </main>
      )}

      {mode === 'bot' && (
        <main className="bo-game">
          <div className="bo-game-topline">
            <span>THE ORBIT TABLE</span>
            <span>BET <b>{bet} ✧</b></span>
          </div>

          <section className="bo-table">
            <div className="bo-player-area bo-dealer-area">
              <div className="bo-player-label">
                <span className="bo-seat-symbol">◉</span>
                <div><strong>the dealer</strong></div>
                <div className="bo-score">
                  {dealerRevealed
                    ? getScore(dealerCards)
                    : `${getScore(dealerCards.slice(0, 1))} + ?`}
                </div>
              </div>

              <div className="bo-cards">
                <AnimatedHand
                  cards={dealerCards}
                  hideSecond={!dealerRevealed}
                  revealSecond={dealerRevealed}
                />
              </div>
            </div>

            <div className="bo-table-divider">
              <span>✧</span><i /><span>◉</span><i /><span>✧</span>
            </div>

            <div className="bo-player-area bo-you-area">
              <div className="bo-player-label">
                <span className="bo-seat-symbol">✧</span>
                <div><strong>YOU</strong></div>
                <div className="bo-score bo-player-score">
                  {getScore(playerCards)}
                </div>
              </div>

              <div className="bo-cards">
                <AnimatedHand cards={playerCards} />
              </div>
            </div>
          </section>

          {message && <div className="bo-error">{message}</div>}

          {gameStatus === 'playing' && (
            <div className="bo-actions">
              <button
                type="button"
                className="bo-hit"
                onClick={hit}
                disabled={busy}
              >
                HIT <span>＋</span>
              </button>

              <button
                type="button"
                className="bo-stand"
                onClick={stand}
                disabled={busy}
              >
                STAND <span>Ⅱ</span>
              </button>
            </div>
          )}

          {busy && (
            <div className="bo-game-loading">
              {gameStatus === 'dealer-turn' ? 'DEALER IS PLAYING...' : 'PLEASE WAIT...'}
            </div>
          )}

          <div className="bo-game-footer">
            <span>✧ blackorbit</span>
            <span>LITTLE ORBIT</span>
          </div>
        </main>
      )}

      {mode === 'result' && (
        <main className="bo-end-screen">
          <div className="bo-result-symbol">
            {result === 'win' || result === 'blackjack' ? '✧' : result === 'draw' ? '◉' : '✧'}
          </div>

          <div className="bo-end-eyebrow">BLACKORBIT</div>

          <div className="bo-result-title">
            {result === 'win' || result === 'blackjack'
              ? 'VICTORY'
              : result === 'lose'
                ? 'DEFEAT'
                : 'DRAW'}
          </div>

          <div className="bo-result-amount">{resultProfitText}</div>

          <div className="bo-result-score">
            {getScore(playerCards)} <span>·</span> {getScore(dealerCards)}
          </div>

          <div className="bo-end-buttons">
            <button
              type="button"
              className="bo-primary-button"
              onClick={returnToHome}
            >
              RETURN TO TABLE
            </button>

            <button
              type="button"
              className="bo-text-button"
              onClick={returnToHome}
            >
              BACK TO BLACKORBIT
            </button>

            <button
              type="button"
              className="bo-text-button bo-exit-button"
              onClick={onHome}
            >
              EXIT TO LITTLE ORBIT
            </button>
          </div>
        </main>
      )}

      {mode === 'owner' && (
  <BlackOrbitPVP
    bet={bet}
    balance={balance}
    onBack={returnToHome}
    onBalanceUpdate={() => {
      loadBalance();
      onBalanceUpdate?.();
    }}
  />
)}
    </div>
  );
}
