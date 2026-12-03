import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Clock } from 'lucide-react';
import { Button } from '@/components/arc/button/button';
import SegmentedControl from '@/components/arc/segmented-control/segmented-control';
import { Progress } from '@/components/arc/progress/progress';
import { Badge } from '@/components/arc/badge/badge';
import { Alert } from '@/components/arc/alert/alert';
import { LABS } from '@/data/labs';
import { TERMS } from '@/data/terms';
import type { LabTabId, PlotCard, SorterCard } from '@/data/types';
import { shuffle, type UserProgress } from '@/lib/storage';

interface MatchTile {
  uid: string;
  pairId: string;
  type: 'term' | 'clue';
  text: string;
}

interface LabsViewProps {
  initialTab: LabTabId;
  progress: UserProgress;
  onAwardXp: (amount: number, label?: string) => void;
  onLabPlotComplete: () => void;
  onLabSorterComplete: (score: number) => void;
  onLabTropeCount: (count: number) => void;
  onLabMatchBest: (sec: number) => void;
}

export function LabsView({
  initialTab,
  progress,
  onAwardXp,
  onLabPlotComplete,
  onLabSorterComplete,
  onLabTropeCount,
  onLabMatchBest,
}: LabsViewProps) {
  const [tab, setTab] = useState<LabTabId>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // --- Lab 1: Plot Mountain ---
  const [storyIdx, setStoryIdx] = useState(0);
  const [plotPlaced, setPlotPlaced] = useState<Record<string, PlotCard>>({});
  const [plotSelected, setPlotSelected] = useState<string | null>(null);
  const [plotFeedback, setPlotFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [plotShake, setPlotShake] = useState<string | null>(null);
  const [plotPool, setPlotPool] = useState<PlotCard[]>(() => shuffle(LABS.plotMountains[0].cards));

  const resetPlot = (idx: number) => {
    setStoryIdx(idx);
    setPlotPlaced({});
    setPlotSelected(null);
    setPlotFeedback(null);
    setPlotShake(null);
    setPlotPool(shuffle(LABS.plotMountains[idx].cards));
  };

  // --- Lab 2: Genre Sorter ---
  const [sorterDeck, setSorterDeck] = useState<SorterCard[]>(() => shuffle(LABS.sorterCards));
  const [sorterIdx, setSorterIdx] = useState(0);
  const [sorterScore, setSorterScore] = useState(0);
  const [sorterCombo, setSorterCombo] = useState(0);
  const [sorterAnswered, setSorterAnswered] = useState<string | null>(null);
  const [sorterDone, setSorterDone] = useState(false);

  const resetSorter = () => {
    setSorterDeck(shuffle(LABS.sorterCards));
    setSorterIdx(0);
    setSorterScore(0);
    setSorterCombo(0);
    setSorterAnswered(null);
    setSorterDone(false);
  };

  const answerSorter = useCallback(
    (bucketId: string) => {
      if (sorterAnswered || sorterDone) return;
      const card = sorterDeck[sorterIdx];
      if (!card) return;
      setSorterAnswered(bucketId);
      if (bucketId === card.bucket) {
        setSorterScore((s) => s + 1);
        setSorterCombo((c) => c + 1);
        onAwardXp(10);
      } else {
        setSorterCombo(0);
      }
    },
    [onAwardXp, sorterAnswered, sorterDeck, sorterDone, sorterIdx]
  );

  const nextSorter = useCallback(() => {
    if (!sorterAnswered) return;
    const nextIdx = sorterIdx + 1;
    if (nextIdx >= sorterDeck.length) {
      setSorterDone(true);
      onLabSorterComplete(sorterScore);
      onAwardXp(25, 'Сортировщик пройден!');
    } else {
      setSorterIdx(nextIdx);
      setSorterAnswered(null);
    }
  }, [onAwardXp, onLabSorterComplete, sorterAnswered, sorterDeck.length, sorterIdx, sorterScore]);

  useEffect(() => {
    if (tab !== 'sorter' || sorterDone) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!sorterAnswered && ['1', '2', '3', '4'].includes(e.key)) {
        const bk = LABS.sorterBuckets[Number(e.key) - 1];
        if (bk) answerSorter(bk.id);
      } else if (sorterAnswered && e.key === 'Enter') {
        nextSorter();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answerSorter, nextSorter, sorterAnswered, sorterDone, tab]);

  // --- Lab 3: Trope Hunter ---
  const [tropeIdx, setTropeIdx] = useState(0);
  const [tropeFound, setTropeFound] = useState<Record<string, boolean>>({});
  const [tropeFeedback, setTropeFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [tropeCompletedIds, setTropeCompletedIds] = useState<Record<string, boolean>>({});
  const [tropeMissIdx, setTropeMissIdx] = useState<number | null>(null);

  // --- Lab 4: Match-Up ---
  const createMatchTiles = (): MatchTile[] => {
    const chosen = shuffle(TERMS).slice(0, 6);
    const list: MatchTile[] = [];
    chosen.forEach((t) => {
      list.push({ uid: `t-${t.id}`, pairId: t.id, type: 'term', text: t.term });
      list.push({ uid: `c-${t.id}`, pairId: t.id, type: 'clue', text: t.shortClue });
    });
    return shuffle(list);
  };

  const [matchTiles, setMatchTiles] = useState<MatchTile[]>(() => createMatchTiles());
  const [matchSelected, setMatchSelected] = useState<MatchTile | null>(null);
  const [matchMatched, setMatchMatched] = useState<Record<string, boolean>>({});
  const [matchWrong, setMatchWrong] = useState<string[]>([]);
  const [matchElapsed, setMatchElapsed] = useState(0);
  const [matchDone, setMatchDone] = useState(false);
  const matchStartRef = useRef<number | null>(null);
  const matchTimerRef = useRef<number | null>(null);

  const stopMatchTimer = useCallback(() => {
    if (matchTimerRef.current !== null) {
      window.clearInterval(matchTimerRef.current);
      matchTimerRef.current = null;
    }
  }, []);

  const resetMatch = useCallback(() => {
    stopMatchTimer();
    matchStartRef.current = null;
    setMatchTiles(createMatchTiles());
    setMatchSelected(null);
    setMatchMatched({});
    setMatchWrong([]);
    setMatchElapsed(0);
    setMatchDone(false);
  }, [stopMatchTimer]);

  useEffect(() => {
    return () => stopMatchTimer();
  }, [stopMatchTimer]);

  // --- Render Helpers ---
  const story = LABS.plotMountains[storyIdx];
  const remainingPlotCards = plotPool.filter((c) => !plotPlaced[c.slotKey]);
  const plotAllDone = Object.keys(plotPlaced).length === story.slots.length;
  const pts = story.slots.map((s) => `${s.x * 10},${s.y * 2.1}`).join(' ');

  const currentTrope = LABS.tropeHunter[tropeIdx];
  const tropeTotalHits = currentTrope.segments.filter((s) => s.hit).length;
  const tropeFoundCount = Object.keys(tropeFound).filter((k) => k.startsWith(`${currentTrope.id}:`)).length;
  const tropeDone = tropeFoundCount >= tropeTotalHits;

  const handleMatchClick = (tile: MatchTile) => {
    if (matchMatched[tile.pairId] || matchDone) return;
    if (matchStartRef.current === null) {
      matchStartRef.current = performance.now();
      matchTimerRef.current = window.setInterval(() => {
        if (matchStartRef.current !== null) {
          setMatchElapsed((performance.now() - matchStartRef.current) / 1000);
        }
      }, 100);
    }

    if (!matchSelected) {
      setMatchSelected(tile);
      return;
    }
    if (matchSelected.uid === tile.uid) {
      setMatchSelected(null);
      return;
    }

    if (matchSelected.pairId === tile.pairId && matchSelected.type !== tile.type) {
      const nextMatched = { ...matchMatched, [tile.pairId]: true };
      setMatchMatched(nextMatched);
      setMatchSelected(null);
      setMatchWrong([]);
      if (Object.keys(nextMatched).length === 6) {
        stopMatchTimer();
        const finalSec = matchStartRef.current ? (performance.now() - matchStartRef.current) / 1000 : matchElapsed;
        setMatchElapsed(finalSec);
        setMatchDone(true);
        onLabMatchBest(finalSec);
        onAwardXp(30, `Все пары за ${finalSec.toFixed(1)} с!`);
      }
    } else {
      setMatchWrong([matchSelected.uid, tile.uid]);
      setMatchSelected(null);
      window.setTimeout(() => setMatchWrong([]), 400);
    }
  };

  return (
    <div className="labs-wrap">
      <h1 className="section-heading">Интерактивная лаборатория</h1>
      <p className="section-sub" style={{ marginBottom: 22 }}>
        Четыре живых тренажёра, где термины не просто читаются, а работают на настоящих текстах.
      </p>

      <div style={{ marginBottom: 24 }}>
        <SegmentedControl
          label="Выбор тренажёра"
          value={tab}
          onValueChange={(v) => setTab(v as LabTabId)}
          options={[
            { value: 'mountain', label: 'Гора сюжета' },
            { value: 'sorter', label: 'Сортировщик жанров' },
            { value: 'trope-hunter', label: 'Охотник за тропами' },
            { value: 'match', label: 'Пары на время' },
          ]}
        />
      </div>

      {/* LAB 1: PLOT MOUNTAIN */}
      {tab === 'mountain' && (
        <div className="lab-stage stage-ice">
          <div className="lab-workbench">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
              <div>
                <h2 className="serif-title" style={{ fontSize: 25, marginBottom: 6 }}>{story.title}</h2>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 15 }}>{story.subtitle}</p>
              </div>
              <SegmentedControl
                label="Выбор произведения"
                value={String(storyIdx)}
                onValueChange={(v) => resetPlot(Number(v))}
                options={[
                  { value: '0', label: '«Муму» (6 точек)' },
                  { value: '1', label: '«Рыбка» (5 точек)' },
                ]}
              />
            </div>

            <div className="mountain-canvas">
              <svg className="mountain-svg" viewBox="0 0 1000 215" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
                <polyline points={pts} fill="none" stroke="#d0cdc8" strokeWidth="4" strokeDasharray="8 6" />
                {story.slots.map((s, i) => {
                  const filled = !!plotPlaced[s.key];
                  const cx = s.x * 10;
                  const cy = s.y * 2.1;
                  return (
                    <g key={s.key}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={filled ? 14 : 11}
                        fill={filled ? '#22b455' : '#ffffff'}
                        stroke={filled ? '#147a38' : '#111111'}
                        strokeWidth="2.5"
                      />
                      <text x={cx} y={cy + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill={filled ? '#ffffff' : '#111111'}>
                        {i + 1}
                      </text>
                      <text x={cx} y={cy - 20} textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#111111">
                        {s.label}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className={`mountain-slots-row ${story.slots.length === 5 ? 'is-five' : ''}`}>
                {story.slots.map((s, i) => {
                  const placed = plotPlaced[s.key];
                  let cls = 'mountain-slot';
                  if (placed) cls += ' is-filled';
                  else if (plotSelected) cls += ' is-targetable';
                  if (plotShake === s.key) cls += ' is-shake';

                  return (
                    <button
                      key={s.key}
                      type="button"
                      className={cls}
                      disabled={!!placed}
                      onClick={() => {
                        if (!plotSelected) {
                          setPlotFeedback({ ok: false, text: 'Сначала выбери карточку эпизода внизу.' });
                          return;
                        }
                        if (plotSelected === s.key) {
                          const cardObj = story.cards.find((c) => c.slotKey === s.key)!;
                          const nextPlaced = { ...plotPlaced, [s.key]: cardObj };
                          setPlotPlaced(nextPlaced);
                          setPlotSelected(null);
                          setPlotShake(null);
                          setPlotFeedback({ ok: true, text: `Точно! Это «${s.label}».` });
                          onAwardXp(10);
                          if (Object.keys(nextPlaced).length === story.slots.length) {
                            onLabPlotComplete();
                            onAwardXp(35, 'Гора сюжета собрана!');
                          }
                        } else {
                          setPlotShake(s.key);
                          setPlotFeedback({
                            ok: false,
                            text: `Для точки «${s.label}» нужен эпизод типа «${s.hint.toLowerCase()}». Попробуй другую точку.`,
                          });
                          window.setTimeout(() => setPlotShake(null), 380);
                        }
                      }}
                    >
                      <span className="slot-title">
                        {i + 1}. {s.label}
                      </span>
                      {placed ? (
                        <span className="slot-placed">{placed.text}</span>
                      ) : (
                        <span className="slot-hint">{s.hint}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {plotFeedback && (
              <div style={{ marginBottom: 16 }}>
                <Alert tone={plotFeedback.ok ? 'success' : 'warning'} title={plotFeedback.ok ? 'Верно' : 'Подсказка'}>
                  {plotFeedback.text}
                </Alert>
              </div>
            )}

            {plotAllDone ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                <Badge tone="success" pill>Гора сюжета полностью собрана</Badge>
                <Button variant="primary" className="btn-brand-green" onClick={() => resetPlot(storyIdx)}>
                  Собрать заново
                </Button>
              </div>
            ) : (
              <>
                <p style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-muted)', margin: '0 0 12px' }}>
                  Нажми на эпизод ниже, а затем на подходящую точку композиции:
                </p>
                <div className="scene-pool">
                  {remainingPlotCards.map((c) => (
                    <button
                      key={c.slotKey}
                      type="button"
                      className={`scene-card ${plotSelected === c.slotKey ? 'is-selected' : ''}`}
                      onClick={() => setPlotSelected((prev) => (prev === c.slotKey ? null : c.slotKey))}
                    >
                      {c.text}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* LAB 2: GENRE SORTER */}
      {tab === 'sorter' && (
        <div className="lab-stage stage-peach">
          <div className="lab-workbench">
            {sorterDone ? (
              <div style={{ textAlign: 'center', padding: '28px 12px' }}>
                <h2 className="serif-title" style={{ fontSize: 32, marginBottom: 10 }}>
                  Верно разложено: {sorterScore} из {sorterDeck.length} (
                  {Math.round((sorterScore / sorterDeck.length) * 100)}%)
                </h2>
                <p style={{ color: 'var(--text-secondary)', margin: '0 0 22px' }}>
                  Теперь ты не перепутаешь басню с лирикой, а былину с драмой.
                </p>
                <Button variant="primary" size="lg" className="btn-brand-green" onClick={resetSorter}>
                  Сыграть ещё раз
                </Button>
              </div>
            ) : (
              <>
                <Progress
                  value={sorterIdx}
                  max={sorterDeck.length}
                  label={`Карточка ${sorterIdx + 1} из ${sorterDeck.length} · Верно: ${sorterScore} · Серия: ${sorterCombo}`}
                  showValue
                />

                <div className="sorter-deck-card">
                  <Badge tone="neutral" pill>Куда относится этот жанр?</Badge>
                  <h2 className="sorter-term">{sorterDeck[sorterIdx].title}</h2>
                  <p className="sorter-clue">{sorterDeck[sorterIdx].clue}</p>
                </div>

                <div className="sorter-buckets">
                  {LABS.sorterBuckets.map((bk, i) => {
                    const card = sorterDeck[sorterIdx];
                    let cls = 'bucket-btn';
                    if (sorterAnswered) {
                      if (bk.id === card.bucket) cls += ' is-correct';
                      else if (bk.id === sorterAnswered) cls += ' is-wrong';
                    }
                    return (
                      <button
                        key={bk.id}
                        type="button"
                        className={cls}
                        disabled={!!sorterAnswered}
                        onClick={() => answerSorter(bk.id)}
                      >
                        <strong>
                          {bk.label} <span className="kbd">{i + 1}</span>
                        </strong>
                        <span>{bk.hint}</span>
                      </button>
                    );
                  })}
                </div>

                {sorterAnswered && (
                  <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <Alert
                      tone={sorterAnswered === sorterDeck[sorterIdx].bucket ? 'success' : 'danger'}
                      title={sorterAnswered === sorterDeck[sorterIdx].bucket ? 'Верно! +10 XP' : 'Подсказка'}
                    >
                      {sorterDeck[sorterIdx].note}
                    </Alert>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <Button variant="primary" onClick={nextSorter}>
                        Дальше <span className="kbd">Enter</span>
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* LAB 3: TROPE HUNTER */}
      {tab === 'trope-hunter' && (
        <div className="lab-stage stage-sage">
          <div className="lab-workbench">
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
              {LABS.tropeHunter.map((item, i) => (
                <Button
                  key={item.id}
                  variant={i === tropeIdx ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => {
                    setTropeIdx(i);
                    setTropeFeedback(null);
                  }}
                >
                  {tropeCompletedIds[item.id] && <Check size={14} strokeWidth={2} aria-hidden="true" />}
                  {i + 1}. {item.targetTerm}
                </Button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
              <Badge tone="neutral" pill>{currentTrope.author}</Badge>
              <Badge tone={tropeDone ? 'success' : 'info'} pill>
                Найдено: {tropeFoundCount} из {tropeTotalHits}
              </Badge>
            </div>

            <h2 className="serif-title" style={{ fontSize: 25, marginBottom: 6 }}>
              Ищем приём: {currentTrope.targetTerm}
            </h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 15 }}>
              {currentTrope.instruction}
            </p>

            <div className="poem-box">
              {currentTrope.segments.map((seg, i) => {
                if (!seg.text.trim()) return <span key={i}>{seg.text}</span>;
                const key = `${currentTrope.id}:${i}`;
                const isFound = !!tropeFound[key];
                const isMiss = tropeMissIdx === i;
                return (
                  <span
                    key={i}
                    role="button"
                    tabIndex={0}
                    className={`poem-seg ${isFound ? 'is-found' : ''} ${isMiss ? 'is-miss' : ''}`}
                    onClick={() => {
                      if (seg.hit) {
                        const nextFound = { ...tropeFound, [key]: true };
                        if (!tropeFound[key]) {
                          setTropeFound(nextFound);
                          onAwardXp(15);
                        }
                        setTropeFeedback({ ok: true, text: seg.why });
                        const nowFound = Object.keys(nextFound).filter((k) => k.startsWith(`${currentTrope.id}:`)).length;
                        if (nowFound >= tropeTotalHits && !tropeCompletedIds[currentTrope.id]) {
                          const nextComp = { ...tropeCompletedIds, [currentTrope.id]: true };
                          setTropeCompletedIds(nextComp);
                          onLabTropeCount(Object.keys(nextComp).length);
                          onAwardXp(20, `Разбор «${currentTrope.targetTerm}» выполнен!`);
                        }
                      } else {
                        setTropeMissIdx(i);
                        window.setTimeout(() => setTropeMissIdx(null), 450);
                        setTropeFeedback({
                          ok: false,
                          text: seg.why || 'Здесь нет искомого приёма, присмотрись к соседней строчке.',
                        });
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        (e.currentTarget as HTMLSpanElement).click();
                      }
                    }}
                  >
                    {seg.text}
                  </span>
                );
              })}
            </div>

            {tropeFeedback ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <Alert
                  tone={tropeFeedback.ok ? 'success' : 'danger'}
                  title={tropeFeedback.ok ? 'Верно!' : 'Попробуй другой фрагмент'}
                >
                  {tropeFeedback.text}
                </Alert>
                {tropeDone && tropeIdx + 1 < LABS.tropeHunter.length && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Button
                      variant="primary"
                      className="btn-brand-green"
                      onClick={() => {
                        setTropeIdx((i) => (i + 1) % LABS.tropeHunter.length);
                        setTropeFeedback(null);
                      }}
                    >
                      Следующий текст
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <p style={{ fontSize: 13.5, color: 'var(--text-muted)', margin: 0 }}>
                Нажимай прямо на строчки внутри стихотворения или пьесы выше.
              </p>
            )}
          </div>
        </div>
      )}

      {/* LAB 4: MATCH-UP */}
      {tab === 'match' && (
        <div className="lab-stage stage-peach">
          <div className="lab-workbench">
            {matchDone ? (
              <div style={{ textAlign: 'center', padding: '32px 12px' }}>
                <Badge tone="success" pill>Поле очищено</Badge>
                <h2 className="serif-title" style={{ fontSize: 38, margin: '12px 0 8px' }}>
                  {matchElapsed.toFixed(1)} сек
                </h2>
                <p style={{ color: 'var(--text-secondary)', margin: '0 0 22px' }}>
                  Все 6 пар собраны.{' '}
                  {progress.stats.bestMatchSec !== null
                    ? `Личный рекорд: ${progress.stats.bestMatchSec.toFixed(1)} сек.`
                    : ''}
                </p>
                <Button variant="primary" size="lg" className="btn-brand-green" onClick={resetMatch}>
                  Новые 6 пар
                </Button>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <h2 className="serif-title" style={{ fontSize: 25, marginBottom: 4 }}>Пары на время</h2>
                    <p style={{ margin: 0, fontSize: 14.5, color: 'var(--text-secondary)' }}>
                      Соедини каждый термин (тёплая карточка) с его кратким смыслом (белая карточка).
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <Badge tone="neutral" icon={<Clock size={14} strokeWidth={1.75} />} pill>
                      {matchElapsed.toFixed(1)} с
                    </Badge>
                    <span style={{ fontSize: 13.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                      {progress.stats.bestMatchSec !== null
                        ? `Рекорд: ${progress.stats.bestMatchSec.toFixed(1)} с`
                        : 'Рекорд: пока нет'}
                    </span>
                    <Button variant="secondary" size="sm" onClick={resetMatch}>
                      Обновить
                    </Button>
                  </div>
                </div>

                <div className="match-grid">
                  {matchTiles.map((tile) => {
                    const isMatched = !!matchMatched[tile.pairId];
                    const isSelected = matchSelected?.uid === tile.uid;
                    const isWrong = matchWrong.includes(tile.uid);
                    let cls = 'match-tile';
                    if (tile.type === 'term') cls += ' is-term';
                    if (isSelected) cls += ' is-selected';
                    if (isMatched) cls += ' is-matched';
                    if (isWrong) cls += ' is-wrong';
                    return (
                      <button
                        key={tile.uid}
                        type="button"
                        className={cls}
                        disabled={isMatched}
                        onClick={() => handleMatchClick(tile)}
                      >
                        {tile.text}
                      </button>
                    );
                  })}
                </div>

                <p style={{ margin: '14px 0 0', fontSize: 13.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                  Собрано пар: {Object.keys(matchMatched).length} из 6
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
