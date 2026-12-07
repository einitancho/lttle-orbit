import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from './supabase';

function makeUUID() {
  return crypto.randomUUID();
}

function makeStar() {
  return {
    id: makeUUID(),
    type: Math.random() < 0.09 ? 'special' : 'normal',
    left: 10 + Math.random() * 75,
    top: 10 + Math.random() * 70,
    rotation: -15 + Math.random() * 30,
    size: 19 + Math.random() * 10,
  };
}

function makeStars() {
  return Array.from({ length: 9 }, makeStar);
}
function playPopSound(type) {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const audio = new AudioContextClass();

    const notes = type === 'special'
      ? [1046.5, 1318.5, 1568]
      : [880, 1174.7];

    notes.forEach((frequency, index) => {
      const oscillator = audio.createOscillator();
      const volume = audio.createGain();
      const start = audio.currentTime + index * 0.045;

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);

      volume.gain.setValueAtTime(0.0001, start);
      volume.gain.exponentialRampToValueAtTime(
        type === 'special' ? 0.035 : 0.025,
        start + 0.012
      );
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);

      oscillator.connect(volume);
      volume.connect(audio.destination);

      oscillator.start(start);
      oscillator.stop(start + 0.22);

      oscillator.onended = () => {
        if (index === notes.length - 1) {
          audio.close();
        }
      };
    });
  } catch (error) {
    console.warn('Star sound unavailable:', error);
  }
}

function StarPopping({ worldId, userId, balanceRefreshKey }) {
  const [stars, setStars] = useState(makeStars);
  const [balance, setBalance] = useState(0);
  const [activePhrase, setActivePhrase] = useState(null);
  const [starReward, setStarReward] = useState(null);
  const [phrase, setPhrase] = useState('');
  const [shopOpen, setShopOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const phraseLength = Array.from(phrase).length;
  const phraseCost = phraseLength * 10;

  const loadBalance = useCallback(async () => {
    const { data, error } = await supabase.rpc('get_star_balance');

    if (error) {
      setError(error.message);
      return;
    }

    setBalance(Number(data) || 0);
  }, []);

  useEffect(() => {
    if (balanceRefreshKey > 0) loadBalance();
  }, [balanceRefreshKey, loadBalance]);

  useEffect(() => {
    if (!worldId || !userId) return;

    let active = true;

    const claimNextPhrase = async () => {
      const { data, error } = await supabase.rpc('claim_next_star_phrase', {
        p_world_id: worldId,
      });

      if (!active) return;

      if (error) {
        setError(error.message);
        return;
      }

      const claimed = Array.isArray(data) ? data[0] : data;

      if (claimed) {
        setActivePhrase(claimed);
      }
    };

    loadBalance();
    claimNextPhrase();

    const phrasePoll = setInterval(() => {
      claimNextPhrase();
    }, 3000);

    const channel = supabase
      .channel(`star-phrases-${worldId}-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'star_phrases',
          filter: `recipient_id=eq.${userId}`,
        },
        (payload) => {
          if (!active || payload.new.world_id !== worldId) return;

          claimNextPhrase();
        }
      )
      .subscribe();

    return () => {
      active = false;
      clearInterval(phrasePoll);
      supabase.removeChannel(channel);
    };
  }, [worldId, userId, loadBalance]);

  const popStar = async (star) => {
    if (busy) return;

    playPopSound(star.type);

    setBusy(true);
    setError('');
    setNotice('');

    try {
      const { data, error } = await supabase.rpc('claim_star', {
        p_star_id: star.id,
        p_star_type: star.type,
      });

      if (error) throw error;

      const result = Array.isArray(data) ? data[0] : data;

      if (result?.new_balance !== undefined) {
        setBalance(Number(result.new_balance));
      } else {
        await loadBalance();
      }

      const points = Number(result?.awarded_points) || (
        star.type === 'special' ? 5 : 1
      );

      setStars((previous) => [
        ...previous.filter((item) => item.id !== star.id),
        makeStar(),
      ]);

      setStarReward({ id: makeUUID(), text: `+${points}`, left: star.left, top: star.top });
      setTimeout(() => setStarReward(null), 850);
    } catch (err) {
      setError(err.message || 'Could not collect this star.');
    } finally {
      setBusy(false);
    }
  };

  const purchasePhrase = async (event) => {
    event.preventDefault();

    if (!phrase.trim() || busy) return;

    if (phraseLength > 150) {
      setError('Your phrase cannot exceed 150 characters.');
      return;
    }

    if (balance < phraseCost) {
      setError('Not enough stars for this phrase.');
      return;
    }

    setBusy(true);
    setError('');
    setNotice('');

    try {
      const { data, error } = await supabase.rpc('purchase_star_phrase', {
        p_phrase: phrase.trim(),
      });

      if (error) throw error;

      const result = Array.isArray(data) ? data[0] : data;

      if (result?.remaining_balance !== undefined) {
        setBalance(Number(result.remaining_balance));
      } else {
        await loadBalance();
      }

      setPhrase('');
      setShopOpen(false);
      setNotice('Your little phrase has been sent.');
    } catch (err) {
      setError(err.message || 'Could not send your phrase.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
    <section className="star-panel">
            <div className="star-panel-heading"><span className="star-balance">✧ {balance}</span><span className="star-panel-title">LITTLE STARS</span><span className="star-heading-spacer"></span></div>
      <div className="star-field">
        {stars.map((star) => (
          <button
            key={star.id}
            type="button"
            className={`popping-star ${star.type === 'special' ? 'special-star' : ''}`}
            style={{
              left: `${star.left}%`,
              top: `${star.top}%`,
              fontSize: `${star.size}px`,
              rotate: `${star.rotation}deg`,
              color: star.type === 'special' ? '#f3d9ec' : '#c58eae',
            }}
            onClick={() => popStar(star)}
            disabled={busy}
            aria-label={star.type === 'special' ? 'Collect special star' : 'Collect star'}
          >
            {star.type === 'special' ? '✦' : '✧'}
          </button>
        ))}
        {starReward && (
          <span
            key={starReward.id}
            className="star-pop-reward"
            style={{
              left: `${starReward.left}%`,
              top: `${starReward.top}%`,
            }}
          >
            {starReward.text}
          </span>
        )}
      </div>

<div className="star-shop-anchor">
        <button
          type="button"
          className="star-shop-icon"
          onClick={() => {
            setShopOpen((value) => !value);
            setError('');
            setNotice('');
          }}
          aria-label="Open star shop"
        >
          ♡
        </button>
      </div>

      {shopOpen && (
        <div className="star-shop-popover">
          <div className="star-shop-top">
            <strong>Send a little phrase</strong>
            <button
              type="button"
              onClick={() => setShopOpen(false)}
              aria-label="Close shop"
            >
              ×
            </button>
          </div>

          <p>A little message for your person.</p>

          <form onSubmit={purchasePhrase}>
            <textarea
              value={phrase}
              onChange={(event) => setPhrase(event.target.value)}
              placeholder="Write something lovely..."
              maxLength={150}
              disabled={busy}
            />

            <div className="phrase-preview">
              {phrase.trim() || 'Your phrase will appear here...'}
            </div>

            <div className="phrase-cost">
              <span>Phrase cost</span>
              <strong>✧ {phraseCost} stars</strong>
            </div>

            <small className="phrase-price-note">
              10 stars per character
            </small>

            <button
              type="submit"
              className="phrase-buy-button"
              disabled={busy || !phrase.trim() || balance < phraseCost}
            >
              {busy ? 'Please wait...' : `Send for ${phraseCost} stars`}
            </button>
          </form>
        </div>
      )}

      {notice && <p className="star-notice">{notice}</p>}
      {error && <p className="star-notice error-message">{error}</p>}
        </section>

    {activePhrase && createPortal(
      <div className="star-phrase-overlay">
        <button
          type="button"
          className="star-phrase-close"
          onClick={() => setActivePhrase(null)}
          aria-label="Close message"
        >
          ×
        </button>
        <div className="fullscreen-star-message">
          <div className="fullscreen-star-decoration">✧ · ✦ · ✧</div>
          <p>{activePhrase.phrase}</p>
          <div className="fullscreen-star-decoration">✧</div>
        </div>
      </div>,
      document.body
    )}

    </>
  );
}

export default StarPopping;


