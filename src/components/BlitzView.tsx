import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Clock, Flame, Heart, X, Zap } from 'lucide-react';
import { Button } from '@/components/arc/button/button';
import { Badge } from '@/components/arc/badge/badge';
import { LABS } from '@/data/labs';
import type { BlitzStatement } from '@/data/types';
import { shuffle, type UserProgress } from '@/lib/storage';

interface BlitzViewProps {
  progress: UserProgress;
  onFinishBlitz: (score: number) => void;
  onGoHome: () => void;
}

export function BlitzView({ progress, onFinishBlitz, onGoHome }: BlitzViewProps) {
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle');
  const [deck, setDeck] = useState<BlitzStatement[]>([]);
  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [hearts, setHearts] = useState(3);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lastNote, setLastNote] = useState<{ ok: boolean; text: string } | null>(null);

  const scoreRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const finishRound = useCallback(
    (finalScore: number) => {
      stopTimer();
      setPhase('done');
      onFinishBlitz(finalScore);
    },
    [onFinishBlitz, stopTimer]
  );

  const startRound = () => {
    stopTimer();
    const shuffled = shuffle(LABS.blitzStatements);
    setDeck(shuffled);
    setIndex(0);
    setTimeLeft(60);
    setHearts(3);
    setScore(0);
    scoreRef.current = 0;
    setCombo(0);
    setMaxCombo(0);
    setLastNote(null);
    setPhase('running');

    timerRef.current = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          finishRound(scoreRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    return () => stopTimer();
  }, [stopTimer]);

  const answer = useCallback(
    (saysTrue: boolean) => {
      if (phase !== 'running') return;
      const item = deck[index];
      if (!item) return;

      const ok = saysTrue === item.isTrue;
      let nextScore = scoreRef.current;
      let nextHearts = hearts;

      if (ok) {
        nextScore += 1;
        scoreRef.current = nextScore;
        setScore(nextScore);
        setCombo((c) => {
          const nc = c + 1;
          setMaxCombo((m) => Math.max(m, nc));
          return nc;
        });
        setLastNote({ ok: true, text: item.fix });
      } else {
        nextHearts -= 1;
        setHearts(nextHearts);
        setCombo(0);
        setLastNote({ ok: false, text: item.fix });
      }

      const nextIdx = index + 1;
      if (nextHearts <= 0 || nextIdx >= deck.length) {
        finishRound(nextScore);
      } else {
        setIndex(nextIdx);
      }
    },
    [deck, finishRound, hearts, index, phase]
  );

  useEffect(() => {
    if (phase !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        answer(false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        answer(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answer, phase]);

  return (
    <section className="blitz-band">
      <div className="blitz-inner">
        {phase === 'idle' && (
          <div style={{ textAlign: 'center', padding: '24px 0 12px' }}>
            <div style={{ marginBottom: 14 }}>
              <Badge tone="neutral" pill>Скоростной режим · 60 секунд</Badge>
            </div>
            <h1 className="serif-title" style={{ fontSize: 'clamp(34px, 5vw, 50px)', color: '#ffffff', marginBottom: 14 }}>
              Блиц-арена: Верю или не верю
            </h1>
            <p style={{ color: 'var(--night-copy)', fontSize: 17, maxWidth: 540, margin: '0 auto 26px' }}>
              На экране появляются утверждения с хитрыми ловушками из экзаменов. У тебя 60 секунд и 3 жизни.
              Можно играть стрелками <span className="kbd">←</span> и <span className="kbd">→</span>.
            </p>
            <div style={{ marginBottom: 24 }}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '8px 16px',
                  borderRadius: 999,
                  background: 'var(--night-surface)',
                  border: '1px solid var(--night-edge)',
                  fontSize: 14,
                  fontWeight: 700,
                }}
              >
                Твой рекорд: {progress.stats.bestBlitzScore} верных
              </span>
            </div>
            <Button variant="primary" size="lg" className="btn-brand-lime" onClick={startRound}>
              <Zap size={18} strokeWidth={2} aria-hidden="true" />
              Начать блиц
            </Button>
          </div>
        )}

        {phase === 'running' && deck[index] && (
          <>
            <div className="blitz-hud">
              <div className="blitz-stat">
                <Clock size={18} strokeWidth={1.75} aria-hidden="true" />
                <span>{timeLeft} с</span>
              </div>
              <div className="blitz-stat blitz-combo">
                <Flame size={18} strokeWidth={1.75} aria-hidden="true" />
                <span>
                  Счёт: {score}
                  {combo >= 2 ? ` · Комбо ×${combo}` : ''}
                </span>
              </div>
              <div className="blitz-hearts" aria-label={`Осталось жизней: ${hearts}`}>
                {[0, 1, 2].map((i) => (
                  <span key={i} className={i < hearts ? '' : 'is-lost'}>
                    <Heart size={18} fill={i < hearts ? 'currentColor' : 'none'} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                ))}
              </div>
            </div>

            <div className="blitz-card">
              <Badge tone="neutral" pill>Утверждение #{index + 1}</Badge>
              <p className="blitz-statement">{deck[index].text}</p>
              <div className="blitz-btns">
                <Button variant="danger" size="lg" onClick={() => answer(false)}>
                  <X size={18} strokeWidth={2} aria-hidden="true" />
                  Неверно <span className="kbd">←</span>
                </Button>
                <Button variant="primary" size="lg" className="btn-brand-green" onClick={() => answer(true)}>
                  <Check size={18} strokeWidth={2} aria-hidden="true" />
                  Верно <span className="kbd">→</span>
                </Button>
              </div>
            </div>

            {lastNote && (
              <div className={`blitz-note ${lastNote.ok ? 'is-ok' : 'is-bad'}`}>
                {lastNote.text}
              </div>
            )}
          </>
        )}

        {phase === 'done' && (
          <div className="blitz-card">
            <Badge tone="danger" pill>Раунд завершён</Badge>
            <h2 className="serif-title" style={{ fontSize: 38, margin: '12px 0 8px' }}>
              Счёт: {score}
            </h2>
            <p style={{ color: 'var(--text-secondary)', margin: '0 0 22px' }}>
              Макс. комбо: <strong>×{maxCombo}</strong> · Лучший рекорд: <strong>{progress.stats.bestBlitzScore}</strong>
            </p>
            {lastNote && !lastNote.ok && (
              <div
                style={{
                  marginBottom: 22,
                  padding: '14px 16px',
                  borderRadius: 12,
                  background: 'var(--scarlet-tint)',
                  color: '#7e1711',
                  fontSize: 14.5,
                  textAlign: 'left',
                }}
              >
                <strong>Последний разбор:</strong> {lastNote.text}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Button variant="primary" size="lg" className="btn-brand-green" onClick={startRound}>
                Сыграть снова
              </Button>
              <Button variant="secondary" size="lg" onClick={onGoHome}>
                На карту курса
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
