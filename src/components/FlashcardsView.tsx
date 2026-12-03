import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/arc/button/button';
import { Select } from '@/components/arc/select/select';
import SegmentedControl from '@/components/arc/segmented-control/segmented-control';
import { Progress } from '@/components/arc/progress/progress';
import { Badge } from '@/components/arc/badge/badge';
import { MODULES } from '@/data/modules';
import { TERMS } from '@/data/terms';
import type { LiteraryTerm } from '@/data/types';
import { shuffle, type UserProgress } from '@/lib/storage';
import { CompletionRing } from './CompletionRing';

const MOD_BY_ID = Object.fromEntries(MODULES.map((m) => [m.id, m]));

interface FlashcardsViewProps {
  initialScope: string;
  progress: UserProgress;
  onMarkMastered: (termId: string) => void;
  onMarkHard: (termId: string) => void;
  onAwardXp: (amount: number, label?: string) => void;
  onGoToQuiz: (scope: string) => void;
}

export function FlashcardsView({
  initialScope,
  progress,
  onMarkMastered,
  onMarkHard,
  onAwardXp,
  onGoToQuiz,
}: FlashcardsViewProps) {
  const [scope, setScope] = useState(initialScope);
  const [side, setSide] = useState<'term' | 'def'>('term');
  const [queue, setQueue] = useState<LiteraryTerm[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownCount, setKnownCount] = useState(0);
  const [repeatCount, setRepeatCount] = useState(0);
  const [done, setDone] = useState(false);

  const hardCount = Object.keys(progress.hard).length;
  const unmasteredCount = TERMS.length - Object.keys(progress.mastered).length;

  const buildDeck = useCallback(
    (targetScope: string, doShuffle: boolean) => {
      let pool: LiteraryTerm[];
      if (targetScope === 'all') pool = TERMS.slice();
      else if (targetScope === 'hard') pool = TERMS.filter((t) => progress.hard[t.id]);
      else if (targetScope === 'unmastered') pool = TERMS.filter((t) => !progress.mastered[t.id]);
      else pool = TERMS.filter((t) => t.moduleId === targetScope);

      if (pool.length === 0) {
        pool = TERMS.slice();
        setScope('all');
      }
      setQueue(doShuffle ? shuffle(pool) : pool);
      setIndex(0);
      setFlipped(false);
      setKnownCount(0);
      setRepeatCount(0);
      setDone(false);
    },
    [progress.hard, progress.mastered]
  );

  useEffect(() => {
    setScope(initialScope);
    buildDeck(initialScope, false);
  }, [initialScope]);

  const handleGrade = useCallback(
    (known: boolean) => {
      if (done || !queue[index]) return;
      const current = queue[index];
      const nextQueue = queue.slice();

      if (known) {
        setKnownCount((c) => c + 1);
        onMarkMastered(current.id);
      } else {
        setRepeatCount((c) => c + 1);
        onMarkHard(current.id);
        const insertAt = Math.min(index + 3, nextQueue.length);
        nextQueue.splice(insertAt, 0, current);
        setQueue(nextQueue);
      }

      const nextIdx = index + 1;
      setFlipped(false);
      if (nextIdx >= nextQueue.length) {
        setDone(true);
        onAwardXp(25, 'Колода пройдена!');
      } else {
        setIndex(nextIdx);
      }
    },
    [done, index, onAwardXp, onMarkHard, onMarkMastered, queue]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || done) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === '1') {
        handleGrade(false);
      } else if (e.key === '2') {
        handleGrade(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done, handleGrade]);

  const scopeOptions = useMemo(
    () => [
      { value: 'all', label: `Все термины (${TERMS.length})` },
      { value: 'unmastered', label: `Ещё не изученные (${unmasteredCount})`, disabled: unmasteredCount === 0 },
      { value: 'hard', label: `Сложные и ошибки (${hardCount})`, disabled: hardCount === 0 },
      ...MODULES.map((m) => ({ value: m.id, label: `Глава ${m.num}: ${m.shortTitle}` })),
    ],
    [hardCount, unmasteredCount]
  );

  const card = queue[index];
  const mod = card ? MOD_BY_ID[card.moduleId] : null;
  const totalActions = knownCount + repeatCount;
  const pct = totalActions ? Math.round((knownCount / totalActions) * 100) : 100;

  return (
    <div className="workspace-wrap">
      <h1 className="section-heading">Умные карточки</h1>
      <p className="section-sub" style={{ marginBottom: 22 }}>
        Если нажать «Ещё повторить», карточка вернётся через 3 шага и сохранится в списке сложных терминов.
      </p>

      <div className="workspace-controls">
        <Select
          label="Колода"
          value={scope}
          onValueChange={(next) => {
            setScope(next);
            buildDeck(next, true);
          }}
          options={scopeOptions}
        />

        <div>
          <SegmentedControl
            label="Сторона карточки"
            value={side}
            onValueChange={(v) => {
              setSide(v as 'term' | 'def');
              setFlipped(false);
            }}
            options={[
              { value: 'term', label: 'Термин → Смысл' },
              { value: 'def', label: 'Смысл → Термин' },
            ]}
          />
        </div>

        <Button variant="secondary" onClick={() => buildDeck(scope, true)}>
          <Shuffle size={16} strokeWidth={1.75} aria-hidden="true" />
          Перемешать
        </Button>
      </div>

      {done ? (
        <div className="summary-box">
          <CompletionRing pct={pct} subtitle="уверенно" />
          <div>
            <h2 className="serif-title" style={{ fontSize: 30, marginBottom: 10 }}>
              Отличная работа!
            </h2>
            <p style={{ color: 'var(--text-secondary)', margin: '0 0 20px' }}>
              Уверенно отвечено: <strong>{knownCount}</strong> · Возвращено на повтор: <strong>{repeatCount}</strong>.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Button variant="primary" className="btn-brand-green" onClick={() => buildDeck(scope, true)}>
                Пройти снова
              </Button>
              <Button variant="secondary" onClick={() => onGoToQuiz(scope)}>
                Закрепить в квизе
              </Button>
            </div>
          </div>
        </div>
      ) : card && mod ? (
        <div className="fc-stage">
          <Progress
            value={index}
            max={queue.length}
            label={`Карточка ${index + 1} из ${queue.length} · Знаю: ${knownCount} · Повтор: ${repeatCount}`}
            showValue
          />

          <div className="fc-scene">
            <div
              className={`fc-card ${flipped ? 'is-flipped' : ''}`}
              role="button"
              tabIndex={0}
              aria-label="Перевернуть карточку"
              onClick={() => setFlipped((f) => !f)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setFlipped((f) => !f);
              }}
            >
              <div className="fc-face fc-front">
                <div className="fc-face-top">
                  <Badge tone="danger" pill>
                    Глава {mod.num}: {mod.shortTitle}
                  </Badge>
                  <span>{side === 'term' ? 'Термин' : 'Определение'}</span>
                </div>
                <div className="fc-front-main">
                  {side === 'term' ? (
                    <h2 className="fc-front-term">{card.term}</h2>
                  ) : (
                    <p className="fc-front-def">{card.definition}</p>
                  )}
                </div>
                <div className="fc-hint">
                  Нажми на карточку или <span className="kbd">Пробел</span>, чтобы перевернуть
                </div>
              </div>

              <div className="fc-face fc-back">
                <div className="fc-face-top">
                  <Badge tone="success" pill>{card.term}</Badge>
                  <span>Разбор</span>
                </div>
                <div className="fc-back-main">
                  <p className="fc-back-def">{card.definition}</p>
                  <p className="fc-back-simple">
                    <strong>Простыми словами:</strong> {card.simple}
                  </p>
                  <p className="fc-back-example">
                    <em>Пример:</em> {card.example}
                  </p>
                </div>
                <div className="fc-hint">Оцени, насколько уверенно ты вспомнил ответ</div>
              </div>
            </div>
          </div>

          <div className="fc-actions">
            <Button variant="secondary" size="lg" onClick={() => handleGrade(false)}>
              <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
              Ещё повторить <span className="kbd">1</span>
            </Button>
            <Button variant="primary" size="lg" className="btn-brand-green" onClick={() => handleGrade(true)}>
              <Check size={16} strokeWidth={2} aria-hidden="true" />
              Знаю уверенно <span className="kbd">2</span>
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
