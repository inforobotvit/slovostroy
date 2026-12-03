import { useState } from 'react';
import { ArrowRight, Check, FlaskConical, HelpCircle, Layers, Search, X, Zap } from 'lucide-react';
import { Button } from '@/components/arc/button/button';
import { Badge } from '@/components/arc/badge/badge';
import { Progress } from '@/components/arc/progress/progress';
import { Alert } from '@/components/arc/alert/alert';
import { MODULES } from '@/data/modules';
import { TERMS } from '@/data/terms';
import { LABS } from '@/data/labs';
import { getRank, pluralRu, type UserProgress } from '@/lib/storage';
import { ModuleIcon } from './ModuleIcon';

interface HomeViewProps {
  progress: UserProgress;
  onAwardXp: (amount: number, label?: string) => void;
  onOpenChapter: (moduleId: string) => void;
  onOpenFlashcards: (scope: string) => void;
  onOpenQuiz: (scope: string, autoStart?: boolean) => void;
  onOpenLabs: () => void;
  onOpenBlitz: () => void;
  onOpenGlossary: () => void;
}

export function HomeView({
  progress,
  onAwardXp,
  onOpenChapter,
  onOpenFlashcards,
  onOpenQuiz,
  onOpenLabs,
  onOpenBlitz,
  onOpenGlossary,
}: HomeViewProps) {
  const [demoIdx, setDemoIdx] = useState(0);
  const [demoPicked, setDemoPicked] = useState<number | null>(null);

  const demo = LABS.heroDemos[demoIdx];
  const masteredTotal = Object.keys(progress.mastered).length;
  const hardCount = Object.keys(progress.hard).length;
  const rank = getRank(progress.xp);

  const handlePickDemo = (idx: number) => {
    if (demoPicked !== null) return;
    setDemoPicked(idx);
    if (idx === demo.correctIndex) {
      onAwardXp(15, 'Отличная разминка!');
    }
  };

  const handleNextDemo = () => {
    setDemoIdx((prev) => (prev + 1) % LABS.heroDemos.length);
    setDemoPicked(null);
  };

  return (
    <>
      <section className="hero-band">
        <div className="container hero-grid">
          <div>
            <div className="hero-meta-row">
              <Badge tone="neutral" pill>80 терминов</Badge>
              <Badge tone="neutral" pill>7 тематических глав</Badge>
            </div>
            <h1 className="hero-title">Литературные термины, которые запоминаются сами</h1>
            <p className="hero-lede">
              Без скучной зубрёжки учебника: короткие разборы с примерами, умные карточки, квиз по цитатам,
              конструктор сюжета и блиц на скорость.
            </p>
            <div className="hero-actions">
              <Button
                variant="primary"
                size="lg"
                className="btn-brand-green"
                onClick={() => onOpenChapter(MODULES[0].id)}
              >
                Начать с 1-й главы
                <ArrowRight size={17} strokeWidth={1.75} aria-hidden="true" />
              </Button>
              <Button variant="secondary" size="lg" onClick={() => onOpenQuiz('all', true)}>
                <HelpCircle size={17} strokeWidth={1.75} aria-hidden="true" />
                Быстрый квиз
              </Button>
            </div>
            <div className="hero-progress-wrap">
              <Progress
                value={masteredTotal}
                max={TERMS.length}
                label={`Звание: ${rank.title} · освоено ${masteredTotal} из ${TERMS.length}`}
                showValue
              />
            </div>
          </div>

          <div className="demo-mat">
            <div className="demo-card">
              <div className="demo-top">
                <Badge tone="danger" pill>{demo.tag}</Badge>
                <div className="demo-dots" role="tablist" aria-label="Выбор мини-задачи">
                  {LABS.heroDemos.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      className={`demo-dot ${i === demoIdx ? 'is-active' : ''}`}
                      aria-label={`Пример ${i + 1}`}
                      onClick={() => {
                        setDemoIdx(i);
                        setDemoPicked(null);
                      }}
                    />
                  ))}
                </div>
              </div>

              <blockquote className="demo-quote">{demo.prompt}</blockquote>
              <p className="demo-question">{demo.question}</p>

              <div className="demo-options">
                {demo.options.map((opt, idx) => {
                  let cls = 'demo-opt';
                  if (demoPicked !== null) {
                    if (idx === demo.correctIndex) cls += ' is-correct';
                    else if (idx === demoPicked) cls += ' is-wrong';
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      className={cls}
                      disabled={demoPicked !== null}
                      onClick={() => handlePickDemo(idx)}
                    >
                      <span>{opt}</span>
                      {demoPicked !== null && idx === demo.correctIndex && (
                        <Check size={16} strokeWidth={2} aria-hidden="true" />
                      )}
                      {demoPicked !== null && idx === demoPicked && idx !== demo.correctIndex && (
                        <X size={16} strokeWidth={2} aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>

              {demoPicked !== null && (
                <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <Alert
                    tone={demoPicked === demo.correctIndex ? 'success' : 'danger'}
                    title={demoPicked === demo.correctIndex ? 'Верно! +15 XP' : 'Не совсем так'}
                  >
                    {demo.explanation}
                  </Alert>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Button variant="secondary" size="sm" onClick={handleNextDemo}>
                      Следующая мини-задача
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="modes-band">
        <div className="container">
          <div className="modes-grid">
            <button type="button" className="mode-cell" onClick={() => onOpenFlashcards('all')}>
              <div className="mode-cell-head">
                <Layers size={20} strokeWidth={1.75} aria-hidden="true" />
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div className="mode-cell-title">Умные карточки</div>
              <div className="mode-cell-desc">Повторение с переворотом и возвратом забытых терминов.</div>
            </button>

            <button type="button" className="mode-cell" onClick={() => onOpenQuiz('all', false)}>
              <div className="mode-cell-head">
                <HelpCircle size={20} strokeWidth={1.75} aria-hidden="true" />
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div className="mode-cell-title">Литературный детектив</div>
              <div className="mode-cell-desc">Квиз с цитатами из классики и мгновенными разборами.</div>
            </button>

            <button type="button" className="mode-cell" onClick={onOpenLabs}>
              <div className="mode-cell-head">
                <FlaskConical size={20} strokeWidth={1.75} aria-hidden="true" />
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div className="mode-cell-title">4 интерактивные лаборатории</div>
              <div className="mode-cell-desc">Гора сюжета, сортировщик жанров, охотник за тропами и пары.</div>
            </button>

            <button type="button" className="mode-cell mode-cell-dark" onClick={onOpenBlitz}>
              <div className="mode-cell-head">
                <Zap size={20} strokeWidth={1.75} style={{ color: 'var(--lime)' }} aria-hidden="true" />
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div className="mode-cell-title">Блиц-арена · 60 сек</div>
              <div className="mode-cell-desc">«Верю — не верю» на скорость, 3 жизни и комбо-множитель.</div>
            </button>
          </div>
        </div>
      </section>

      <section className="section-pad">
        <div className="container">
          <div className="section-header-row">
            <div>
              <h2 className="section-heading">7 тематических глав вместо алфавитной каши</h2>
              <p className="section-sub">
                Термины сгруппированы по смыслу, чтобы мозг запоминал их в связках и сразу видел отличия между похожими понятиями.
              </p>
            </div>
            <Button variant="secondary" onClick={onOpenGlossary}>
              <Search size={16} strokeWidth={1.75} aria-hidden="true" />
              Весь словарь (80)
            </Button>
          </div>

          {hardCount > 0 && (
            <div className="hard-banner">
              <div className="hard-banner-text">
                <strong>
                  Тренажёр ошибок: {pluralRu(hardCount, 'отмечен', 'отмечены', 'отмечено')} {hardCount}{' '}
                  {pluralRu(hardCount, 'сложный термин', 'сложных термина', 'сложных терминов')}
                </strong>
                <span>Сюда автоматически попадают термины из твоих ошибок и закладок. Отработай именно их.</span>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Button variant="primary" size="sm" onClick={() => onOpenFlashcards('hard')}>
                  Повторить карточки
                </Button>
                <Button variant="secondary" size="sm" onClick={() => onOpenQuiz('hard', true)}>
                  Квиз по ошибкам
                </Button>
              </div>
            </div>
          )}

          <div className="chapter-list">
            {MODULES.map((m) => {
              const modTerms = TERMS.filter((t) => t.moduleId === m.id);
              const done = modTerms.filter((t) => progress.mastered[t.id]).length;
              return (
                <div key={m.id} className="chapter-row">
                  <div className="chapter-num">
                    <span>{m.num}</span>
                    <ModuleIcon name={m.icon} size={18} />
                  </div>
                  <div>
                    <button
                      type="button"
                      className="chapter-info-title"
                      onClick={() => onOpenChapter(m.id)}
                    >
                      {m.title}
                    </button>
                    <p className="chapter-info-tag">{m.tagline}</p>
                  </div>
                  <div>
                    <Progress
                      value={done}
                      max={modTerms.length}
                      label={`${done} из ${modTerms.length} терминов`}
                      showValue
                    />
                  </div>
                  <div className="chapter-actions">
                    <Button variant="primary" size="sm" onClick={() => onOpenChapter(m.id)}>
                      Открыть
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => onOpenFlashcards(m.id)}>
                      Карточки
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onOpenQuiz(m.id, true)}>
                      Квиз
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
