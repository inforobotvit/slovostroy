import { useCallback, useEffect, useState } from 'react';
import SegmentedControl from '@/components/arc/segmented-control/segmented-control';
import { AnimatedCounter } from '@/components/arc/animated-counter/animated-counter';
import { MODULES } from '@/data/modules';
import { TERMS } from '@/data/terms';
import type { LabTabId } from '@/data/types';
import {
  ACHIEVEMENTS,
  defaultProgress,
  loadProgress,
  resetProgress,
  saveProgress,
  type UserProgress,
} from '@/lib/storage';
import { HomeView } from './components/HomeView';
import { ChapterView } from './components/ChapterView';
import { FlashcardsView } from './components/FlashcardsView';
import { QuizView } from './components/QuizView';
import { LabsView } from './components/LabsView';
import { BlitzView } from './components/BlitzView';
import { GlossaryView } from './components/GlossaryView';
import { ProfileDialog } from './components/ProfileDialog';

type RouteId = 'home' | 'chapter' | 'flashcards' | 'quiz' | 'labs' | 'blitz' | 'glossary';

interface ToastItem {
  id: number;
  text: string;
  accent?: string;
}

const NAV_OPTIONS = [
  { value: 'home', label: 'Карта' },
  { value: 'flashcards', label: 'Карточки' },
  { value: 'quiz', label: 'Квиз' },
  { value: 'labs', label: 'Лаборатория' },
  { value: 'blitz', label: 'Блиц' },
  { value: 'glossary', label: 'Словарь' },
];

export function App() {
  const [progress, setProgress] = useState<UserProgress>(() => defaultProgress());
  const [route, setRoute] = useState<RouteId>('home');
  const [chapterId, setChapterId] = useState<string>(MODULES[0].id);
  const [highlightTermId, setHighlightTermId] = useState<string | null>(null);
  const [fcScope, setFcScope] = useState<string>('all');
  const [quizScope, setQuizScope] = useState<string>('all');
  const [quizAutoStart, setQuizAutoStart] = useState<boolean>(false);
  const [labTab, setLabTab] = useState<LabTabId>('mountain');
  const [profileOpen, setProfileOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Hydrate progress safely after first render
  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  const pushToast = useCallback((text: string, accent?: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, text, accent }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  const mutateProgress = useCallback(
    (updater: (prev: UserProgress) => UserProgress) => {
      setProgress((prev) => {
        const next = updater(prev);
        const newlyUnlocked: string[] = [];
        const check = (id: string, cond: boolean) => {
          if (cond && !next.achievements[id]) {
            next.achievements = { ...next.achievements, [id]: true };
            newlyUnlocked.push(id);
          }
        };
        const masteredCount = Object.keys(next.mastered).length;
        check('first-step', masteredCount >= 1);
        check('ten-terms', masteredCount >= 10);
        check('quiz-ace', next.stats.bestQuizPct >= 80);
        check('plot-builder', next.stats.labsPlotDone >= 1);
        check('genre-sorter', next.stats.labsSorterBest >= 12);
        check('trope-hunter', next.stats.labsTropeDone >= 3);
        check('match-fast', next.stats.bestMatchSec !== null && next.stats.bestMatchSec <= 30);
        check('blitz-hero', next.stats.bestBlitzScore >= 10);

        saveProgress(next);
        newlyUnlocked.forEach((id) => {
          const meta = ACHIEVEMENTS.find((a) => a.id === id);
          if (meta) pushToast(`Достижение: ${meta.title}`, '★');
        });
        return next;
      });
    },
    [pushToast]
  );

  const awardXp = useCallback(
    (amount: number, label?: string) => {
      if (amount <= 0) return;
      mutateProgress((prev) => ({ ...prev, xp: prev.xp + amount }));
      if (label) pushToast(label, `+${amount} XP`);
    },
    [mutateProgress, pushToast]
  );

  const toggleMastered = useCallback(
    (termId: string) => {
      let gained = false;
      mutateProgress((prev) => {
        const nextMastered = { ...prev.mastered };
        const nextHard = { ...prev.hard };
        let nextXp = prev.xp;
        if (nextMastered[termId]) {
          delete nextMastered[termId];
        } else {
          nextMastered[termId] = true;
          delete nextHard[termId];
          nextXp += 10;
          gained = true;
        }
        return { ...prev, mastered: nextMastered, hard: nextHard, xp: nextXp };
      });
      if (gained) pushToast('Термин освоен', '+10 XP');
    },
    [mutateProgress, pushToast]
  );

  const markMasteredSilent = useCallback(
    (termId: string) => {
      mutateProgress((prev) => {
        const was = !!prev.mastered[termId];
        const nextMastered = { ...prev.mastered, [termId]: true };
        const nextHard = { ...prev.hard };
        delete nextHard[termId];
        return { ...prev, mastered: nextMastered, hard: nextHard, xp: prev.xp + (was ? 0 : 10) };
      });
    },
    [mutateProgress]
  );

  const toggleHard = useCallback(
    (termId: string) => {
      mutateProgress((prev) => {
        const nextHard = { ...prev.hard };
        if (nextHard[termId]) delete nextHard[termId];
        else nextHard[termId] = true;
        return { ...prev, hard: nextHard };
      });
    },
    [mutateProgress]
  );

  const markHardAuto = useCallback(
    (termId: string) => {
      mutateProgress((prev) => ({ ...prev, hard: { ...prev.hard, [termId]: true } }));
    },
    [mutateProgress]
  );

  const go = useCallback((nextRoute: RouteId) => {
    setRoute(nextRoute);
    setHighlightTermId(null);
    if (nextRoute !== 'quiz') setQuizAutoStart(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const navValue = route === 'chapter' ? 'home' : route;
  const masteredCount = Object.keys(progress.mastered).length;

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="nav-pill">
          <button type="button" className="brand" onClick={() => go('home')} aria-label="Словострой — на главную">
            <span className="brand-mark" aria-hidden="true" />
            <span className="brand-name">
              Словострой<span className="brand-dot">.</span>
            </span>
          </button>

          <div className="desktop-nav">
            <SegmentedControl
              label="Разделы приложения"
              value={navValue}
              onValueChange={(v) => {
                setQuizAutoStart(false);
                go(v as RouteId);
              }}
              options={NAV_OPTIONS}
            />
          </div>

          <button
            type="button"
            className="stat-pill"
            onClick={() => setProfileOpen(true)}
            title="Прогресс и достижения"
          >
            <span className="stat-xp-inline">
              <AnimatedCounter value={progress.xp} />
              <span style={{ marginLeft: 4 }}>XP</span>
            </span>
            <span className="stat-pill-sep" aria-hidden="true" />
            <span className="stat-mastered">
              {masteredCount}/{TERMS.length}
            </span>
          </button>
        </div>

        <div className="mobile-nav-row">
          <SegmentedControl
            label="Мобильная навигация"
            value={navValue}
            onValueChange={(v) => {
              setQuizAutoStart(false);
              go(v as RouteId);
            }}
            options={NAV_OPTIONS}
            fullWidth
          />
        </div>
      </header>

      <main className="main-view" tabIndex={-1}>
        {route === 'home' && (
          <HomeView
            progress={progress}
            onAwardXp={awardXp}
            onOpenChapter={(modId) => {
              setChapterId(modId);
              setHighlightTermId(null);
              go('chapter');
            }}
            onOpenFlashcards={(scope) => {
              setFcScope(scope);
              go('flashcards');
            }}
            onOpenQuiz={(scope, auto) => {
              setQuizScope(scope);
              setQuizAutoStart(!!auto);
              setRoute('quiz');
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }}
            onOpenLabs={() => go('labs')}
            onOpenBlitz={() => go('blitz')}
            onOpenGlossary={() => go('glossary')}
          />
        )}

        {route === 'chapter' && (
          <ChapterView
            chapterId={chapterId}
            highlightTermId={highlightTermId}
            progress={progress}
            onBackHome={() => go('home')}
            onJumpToTerm={(modId, termId) => {
              setChapterId(modId);
              setHighlightTermId(termId);
              setRoute('chapter');
            }}
            onToggleMastered={toggleMastered}
            onToggleHard={toggleHard}
            onOpenFlashcards={(modId) => {
              setFcScope(modId);
              go('flashcards');
            }}
            onOpenQuiz={(modId) => {
              setQuizScope(modId);
              setQuizAutoStart(true);
              setRoute('quiz');
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }}
            onOpenLab={(tab) => {
              setLabTab(tab);
              go('labs');
            }}
            onOpenChapter={(modId) => {
              setChapterId(modId);
              setHighlightTermId(null);
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }}
            onOpenBlitz={() => go('blitz')}
          />
        )}

        {route === 'flashcards' && (
          <FlashcardsView
            initialScope={fcScope}
            progress={progress}
            onMarkMastered={markMasteredSilent}
            onMarkHard={markHardAuto}
            onAwardXp={awardXp}
            onGoToQuiz={(scope) => {
              setQuizScope(scope);
              setQuizAutoStart(true);
              setRoute('quiz');
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }}
          />
        )}

        {route === 'quiz' && (
          <QuizView
            initialScope={quizScope}
            autoStart={quizAutoStart}
            progress={progress}
            onAwardXp={awardXp}
            onMarkHard={markHardAuto}
            onRecordQuizResult={(pct) => {
              mutateProgress((prev) => ({
                ...prev,
                stats: {
                  ...prev.stats,
                  quizzesCompleted: prev.stats.quizzesCompleted + 1,
                  bestQuizPct: Math.max(prev.stats.bestQuizPct, pct),
                },
              }));
            }}
            onDrillHardFlashcards={() => {
              setFcScope('hard');
              go('flashcards');
            }}
          />
        )}

        {route === 'labs' && (
          <LabsView
            initialTab={labTab}
            progress={progress}
            onAwardXp={awardXp}
            onLabPlotComplete={() => {
              mutateProgress((prev) => ({
                ...prev,
                stats: { ...prev.stats, labsPlotDone: prev.stats.labsPlotDone + 1 },
              }));
            }}
            onLabSorterComplete={(score) => {
              mutateProgress((prev) => ({
                ...prev,
                stats: { ...prev.stats, labsSorterBest: Math.max(prev.stats.labsSorterBest, score) },
              }));
            }}
            onLabTropeCount={(count) => {
              mutateProgress((prev) => ({
                ...prev,
                stats: { ...prev.stats, labsTropeDone: Math.max(prev.stats.labsTropeDone, count) },
              }));
            }}
            onLabMatchBest={(sec) => {
              mutateProgress((prev) => ({
                ...prev,
                stats: {
                  ...prev.stats,
                  bestMatchSec: prev.stats.bestMatchSec === null ? sec : Math.min(prev.stats.bestMatchSec, sec),
                },
              }));
            }}
          />
        )}

        {route === 'blitz' && (
          <BlitzView
            progress={progress}
            onFinishBlitz={(score) => {
              mutateProgress((prev) => ({
                ...prev,
                xp: prev.xp + score * 5,
                stats: { ...prev.stats, bestBlitzScore: Math.max(prev.stats.bestBlitzScore, score) },
              }));
              if (score > 0) pushToast(`Блиц: ${score} верных!`, `+${score * 5} XP`);
            }}
            onGoHome={() => go('home')}
          />
        )}

        {route === 'glossary' && (
          <GlossaryView
            progress={progress}
            onToggleMastered={toggleMastered}
            onJumpToTerm={(modId, termId) => {
              setChapterId(modId);
              setHighlightTermId(termId);
              setRoute('chapter');
            }}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <div className="brand-name footer-wordmark">
              Словострой<span className="brand-dot">.</span>
            </div>
            <p className="footer-note">
              80 литературных терминов: теория, умные карточки, разбор текстов и игры. Прогресс сохраняется локально в вашем браузере.
            </p>
          </div>
          <div className="footer-links">
            <button type="button" className="footer-btn" onClick={() => go('home')}>Карта курса</button>
            <button type="button" className="footer-btn" onClick={() => go('labs')}>Лаборатория</button>
            <button type="button" className="footer-btn" onClick={() => go('glossary')}>Весь словарь</button>
            <button type="button" className="footer-btn" onClick={() => setProfileOpen(true)}>Достижения</button>
          </div>
        </div>
      </footer>

      <ProfileDialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        progress={progress}
        onResetProgress={() => {
          setProgress(resetProgress());
          pushToast('Прогресс сброшен');
        }}
      />

      <div className="toast-root" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.accent && <span className="toast-accent">{t.accent}</span>}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
