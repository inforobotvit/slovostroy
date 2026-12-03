import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Check, FlaskConical, HelpCircle, Layers } from 'lucide-react';
import { Button } from '@/components/arc/button/button';
import { Badge } from '@/components/arc/badge/badge';
import { MODULES } from '@/data/modules';
import { TERMS } from '@/data/terms';
import type { LabTabId } from '@/data/types';
import type { UserProgress } from '@/lib/storage';

const TERM_BY_ID = Object.fromEntries(TERMS.map((t) => [t.id, t]));

interface ChapterViewProps {
  chapterId: string;
  highlightTermId: string | null;
  progress: UserProgress;
  onBackHome: () => void;
  onJumpToTerm: (moduleId: string, termId: string) => void;
  onToggleMastered: (termId: string) => void;
  onToggleHard: (termId: string) => void;
  onOpenFlashcards: (moduleId: string) => void;
  onOpenQuiz: (moduleId: string) => void;
  onOpenLab: (tab: LabTabId) => void;
  onOpenChapter: (moduleId: string) => void;
  onOpenBlitz: () => void;
}

export function ChapterView({
  chapterId,
  highlightTermId,
  progress,
  onBackHome,
  onJumpToTerm,
  onToggleMastered,
  onToggleHard,
  onOpenFlashcards,
  onOpenQuiz,
  onOpenLab,
  onOpenChapter,
  onOpenBlitz,
}: ChapterViewProps) {
  const [flashingId, setFlashingId] = useState<string | null>(null);

  const modIdx = Math.max(0, MODULES.findIndex((m) => m.id === chapterId));
  const mod = MODULES[modIdx];
  const nextMod = MODULES[modIdx + 1] ?? null;
  const modTerms = TERMS.filter((t) => t.moduleId === mod.id);
  const doneCount = modTerms.filter((t) => progress.mastered[t.id]).length;

  useEffect(() => {
    if (!highlightTermId) return;
    const t = setTimeout(() => {
      const el = document.getElementById(`term-${highlightTermId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setFlashingId(highlightTermId);
        setTimeout(() => setFlashingId(null), 1800);
      }
    }, 60);
    return () => clearTimeout(t);
  }, [highlightTermId, chapterId]);

  return (
    <div className="container">
      <div className="breadcrumb-bar">
        <Button variant="ghost" size="sm" onClick={onBackHome}>
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          Все 7 глав
        </Button>
        <Badge tone={doneCount === modTerms.length ? 'success' : 'neutral'} pill>
          Изучено в главе: {doneCount} из {modTerms.length}
        </Badge>
      </div>

      <section className="chapter-hero">
        <div className="chapter-hero-top">
          <div>
            <div className="chapter-rubric">Глава {mod.num}</div>
            <h1 className="section-heading">{mod.title}</h1>
            <p className="section-sub">{mod.tagline}</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Button variant="primary" className="btn-brand-green" onClick={() => onOpenFlashcards(mod.id)}>
              <Layers size={16} strokeWidth={1.75} aria-hidden="true" />
              Карточки главы
            </Button>
            <Button variant="secondary" onClick={() => onOpenQuiz(mod.id)}>
              <HelpCircle size={16} strokeWidth={1.75} aria-hidden="true" />
              Квиз по главе
            </Button>
            {mod.recommendedLab && (
              <Button variant="secondary" onClick={() => onOpenLab(mod.recommendedLab!)}>
                <FlaskConical size={16} strokeWidth={1.75} aria-hidden="true" />
                Практика
              </Button>
            )}
          </div>
        </div>

        <div className={`mental-model-box stage-${mod.stageColor}`}>
          <div className="mental-model-label">Главная идея главы</div>
          <p className="mental-model-text">{mod.mentalModel}</p>
        </div>
      </section>

      <section className="terms-stack">
        {modTerms.map((t) => {
          const isDone = !!progress.mastered[t.id];
          const isHard = !!progress.hard[t.id];
          const compareTerms = t.compareWith.map((cid) => TERM_BY_ID[cid]).filter(Boolean);

          return (
            <article
              key={t.id}
              id={`term-${t.id}`}
              className={`term-item ${isDone ? 'is-mastered' : ''} ${flashingId === t.id ? 'is-flash' : ''}`}
            >
              <div className="term-head">
                <h2 className="term-title">{t.term}</h2>
                <div className="term-tools">
                  <Button
                    variant={isHard ? 'secondary' : 'ghost'}
                    size="sm"
                    onClick={() => onToggleHard(t.id)}
                  >
                    <Bookmark size={15} strokeWidth={1.75} aria-hidden="true" />
                    {isHard ? 'В сложных' : 'Сложный'}
                  </Button>
                  <Button
                    variant={isDone ? 'primary' : 'secondary'}
                    size="sm"
                    className={isDone ? 'btn-brand-green' : undefined}
                    onClick={() => onToggleMastered(t.id)}
                  >
                    <Check size={15} strokeWidth={2} aria-hidden="true" />
                    {isDone ? 'Изучено' : 'Отметить'}
                  </Button>
                </div>
              </div>

              <p className="term-def">{t.definition}</p>

              <div className="term-details-grid">
                <div className="term-subbox">
                  <div className="term-sublabel">Простыми словами</div>
                  <p className="term-subtext">{t.simple}</p>
                </div>
                <div className="term-subbox term-subbox-quote">
                  <div className="term-sublabel">Пример из литературы</div>
                  <p className="term-subtext">{t.example}</p>
                </div>
              </div>

              {compareTerms.length > 0 && (
                <div className="term-compare">
                  <span>Сравни и не перепутай:</span>
                  {compareTerms.map((ct) => (
                    <Button
                      key={ct.id}
                      variant="secondary"
                      size="sm"
                      onClick={() => onJumpToTerm(ct.moduleId, ct.id)}
                    >
                      {ct.term}
                    </Button>
                  ))}
                </div>
              )}
            </article>
          );
        })}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
            paddingTop: 18,
            borderTop: '1px solid var(--border)',
          }}
        >
          <Button variant="primary" className="btn-brand-green" onClick={() => onOpenQuiz(mod.id)}>
            Проверить себя в квизе по главе {mod.num}
          </Button>
          {nextMod ? (
            <Button variant="secondary" onClick={() => onOpenChapter(nextMod.id)}>
              Следующая глава: {nextMod.shortTitle}
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </Button>
          ) : (
            <Button variant="primary" onClick={onOpenBlitz}>
              Финальное испытание: Блиц-арена
            </Button>
          )}
        </div>
      </section>
    </div>
  );
}
