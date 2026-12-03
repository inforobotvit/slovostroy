import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/arc/button/button';
import { Select } from '@/components/arc/select/select';
import { Progress } from '@/components/arc/progress/progress';
import { Badge } from '@/components/arc/badge/badge';
import { Alert } from '@/components/arc/alert/alert';
import { MODULES } from '@/data/modules';
import { TERMS } from '@/data/terms';
import { LABS } from '@/data/labs';
import type { DetectiveQuestion } from '@/data/types';
import { shuffle, type UserProgress } from '@/lib/storage';
import { CompletionRing } from './CompletionRing';

interface QuizViewProps {
  initialScope: string;
  autoStart: boolean;
  progress: UserProgress;
  onAwardXp: (amount: number, label?: string) => void;
  onMarkHard: (termId: string) => void;
  onRecordQuizResult: (pct: number) => void;
  onDrillHardFlashcards: () => void;
}

export function QuizView({
  initialScope,
  autoStart,
  progress,
  onAwardXp,
  onMarkHard,
  onRecordQuizResult,
  onDrillHardFlashcards,
}: QuizViewProps) {
  const [scope, setScope] = useState(initialScope);
  const [count, setCount] = useState('10');
  const [questions, setQuestions] = useState<DetectiveQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState<DetectiveQuestion[]>([]);
  const [phase, setPhase] = useState<'setup' | 'active' | 'done'>('setup');

  const hardCount = Object.keys(progress.hard).length;

  const buildQuestions = useCallback(
    (targetScope: string, totalCount: number): DetectiveQuestion[] => {
      let pool =
        targetScope === 'all'
          ? TERMS.slice()
          : targetScope === 'hard'
            ? TERMS.filter((t) => progress.hard[t.id])
            : TERMS.filter((t) => t.moduleId === targetScope);

      if (pool.length < 4) pool = TERMS.slice();

      const result: DetectiveQuestion[] = [];
      const matchingHandcrafted = LABS.detectiveQuestions.filter((q) => {
        if (targetScope === 'all') return true;
        if (targetScope === 'hard') return !!progress.hard[q.termId];
        return q.moduleId === targetScope;
      });

      shuffle(matchingHandcrafted)
        .slice(0, Math.min(Math.ceil(totalCount * 0.5), matchingHandcrafted.length))
        .forEach((hq) => {
          result.push({ ...hq, options: shuffle(hq.options) });
        });

      const usedIds = new Set(result.map((q) => q.termId));
      const remaining = shuffle(pool.filter((t) => !usedIds.has(t.id)));

      for (const term of remaining) {
        if (result.length >= totalCount) break;
        const sameMod = TERMS.filter((t) => t.id !== term.id && t.moduleId === term.moduleId);
        const otherMod = TERMS.filter((t) => t.id !== term.id && t.moduleId !== term.moduleId);
        const distractors = shuffle(sameMod)
          .slice(0, 2)
          .concat(shuffle(otherMod).slice(0, 3))
          .slice(0, 3)
          .map((d) => d.term);

        const useSimple = Math.random() < 0.35;
        result.push({
          moduleId: term.moduleId,
          termId: term.id,
          badge: useSimple ? 'Угадай по смыслу' : 'Точное определение',
          quote: useSimple ? term.simple : term.definition,
          question: 'Какой литературный термин описан выше?',
          options: shuffle([term.term, ...distractors]),
          answer: term.term,
          explanation: `${term.term}: ${term.shortClue}. Пример: ${term.example}`,
        });
      }

      return shuffle(result).slice(0, totalCount);
    },
    [progress.hard]
  );

  const startQuiz = useCallback(
    (overrideScope?: string) => {
      const useScope = overrideScope ?? scope;
      const list = buildQuestions(useScope, Number(count));
      setQuestions(list);
      setIndex(0);
      setAnswered(null);
      setCorrect(0);
      setMistakes([]);
      setPhase('active');
    },
    [buildQuestions, count, scope]
  );

  useEffect(() => {
    setScope(initialScope);
    if (autoStart) {
      const list = buildQuestions(initialScope, Number(count));
      setQuestions(list);
      setIndex(0);
      setAnswered(null);
      setCorrect(0);
      setMistakes([]);
      setPhase('active');
    } else {
      setPhase('setup');
    }
  }, [initialScope, autoStart]);

  const currentQ = questions[index];

  const handleAnswer = useCallback(
    (opt: string) => {
      if (answered !== null || !currentQ) return;
      setAnswered(opt);
      if (opt === currentQ.answer) {
        setCorrect((c) => c + 1);
        onAwardXp(15);
      } else {
        setMistakes((prev) => [...prev, currentQ]);
        onMarkHard(currentQ.termId);
      }
    },
    [answered, currentQ, onAwardXp, onMarkHard]
  );

  const handleNext = useCallback(() => {
    if (answered === null) return;
    const nextIdx = index + 1;
    if (nextIdx >= questions.length) {
      const pct = Math.round((correct / questions.length) * 100);
      setPhase('done');
      onRecordQuizResult(pct);
      onAwardXp(30, `Квиз завершён: ${pct}%`);
    } else {
      setIndex(nextIdx);
      setAnswered(null);
    }
  }, [answered, correct, index, onAwardXp, onRecordQuizResult, questions.length]);

  useEffect(() => {
    if (phase !== 'active' || !currentQ) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (answered === null && ['1', '2', '3', '4'].includes(e.key)) {
        const opt = currentQ.options[Number(e.key) - 1];
        if (opt) handleAnswer(opt);
      } else if (answered !== null && e.key === 'Enter') {
        handleNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answered, currentQ, handleAnswer, handleNext, phase]);

  const scopeOptions = useMemo(
    () => [
      { value: 'all', label: 'Весь курс (80 терминов)' },
      { value: 'hard', label: `Мои ошибки и сложные (${hardCount})`, disabled: hardCount === 0 },
      ...MODULES.map((m) => ({ value: m.id, label: `Глава ${m.num}: ${m.shortTitle}` })),
    ],
    [hardCount]
  );

  if (phase === 'setup') {
    return (
      <div className="workspace-wrap">
        <h1 className="section-heading">Квиз «Литературный детектив»</h1>
        <p className="section-sub" style={{ marginBottom: 26 }}>
          Смешиваем живые цитаты из классики и точные определения. После каждого ответа показываем разбор, чтобы ошибка сразу превращалась в знание.
        </p>

        <div className="lab-stage stage-ice">
          <div className="lab-workbench">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 22 }}>
              <Select label="Тема квиза" value={scope} onValueChange={setScope} options={scopeOptions} />
              <Select
                label="Количество вопросов"
                value={count}
                onValueChange={setCount}
                options={[
                  { value: '8', label: '8 вопросов (~2 мин)' },
                  { value: '10', label: '10 вопросов (~3 мин)' },
                  { value: '15', label: '15 вопросов (~5 мин)' },
                ]}
              />
            </div>

            <Button variant="primary" size="lg" className="btn-brand-green" onClick={() => startQuiz()}>
              Начать квиз
              <ArrowRight size={17} strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    const pct = questions.length ? Math.round((correct / questions.length) * 100) : 0;
    return (
      <div className="workspace-wrap">
        <div className="summary-box">
          <CompletionRing pct={pct} subtitle={`${correct} из ${questions.length}`} />
          <div>
            <h2 className="serif-title" style={{ fontSize: 32, marginBottom: 10 }}>
              {pct >= 80 ? 'Блестящий результат!' : pct >= 50 ? 'Хороший шаг вперёд!' : 'Отличная тренировка!'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', margin: '0 0 20px' }}>
              {mistakes.length > 0
                ? 'Термины с ошибками автоматически добавлены в твой список «Сложные».'
                : 'Ни одной ошибки: ты прекрасно ориентируешься в этих терминах.'}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Button variant="primary" className="btn-brand-green" onClick={() => startQuiz()}>
                Пройти ещё раз
              </Button>
              {mistakes.length > 0 ? (
                <Button variant="secondary" onClick={onDrillHardFlashcards}>
                  Повторить ошибки в карточках
                </Button>
              ) : (
                <Button variant="secondary" onClick={() => setPhase('setup')}>
                  Выбрать другую главу
                </Button>
              )}
            </div>
          </div>
        </div>

        {mistakes.length > 0 && (
          <div style={{ marginTop: 28 }}>
            <h3 className="serif-title" style={{ fontSize: 22, marginBottom: 12 }}>
              Что стоит закрепить ({mistakes.length})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {mistakes.map((m, idx) => (
                <Alert key={`${m.termId}-${idx}`} tone="danger" title={m.answer}>
                  {m.explanation}
                </Alert>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (!currentQ) return null;
  const isRight = answered === currentQ.answer;

  return (
    <div className="workspace-wrap">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
        <Button variant="ghost" size="sm" onClick={() => setPhase('setup')}>
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          Настройки квиза
        </Button>
        <Badge tone="neutral" pill>
          Вопрос {index + 1} / {questions.length} · Верно: {correct}
        </Badge>
      </div>

      <div style={{ marginBottom: 20 }}>
        <Progress value={index + (answered ? 1 : 0)} max={questions.length} />
      </div>

      <div className="quiz-card">
        <Badge tone="danger" pill>{currentQ.badge}</Badge>
        <blockquote className="quiz-quote">{currentQ.quote}</blockquote>
        <p className="quiz-question">{currentQ.question}</p>

        <div className="quiz-options">
          {currentQ.options.map((opt, idx) => {
            let cls = 'quiz-opt';
            if (answered !== null) {
              if (opt === currentQ.answer) cls += ' is-correct';
              else if (opt === answered) cls += ' is-wrong';
            }
            return (
              <button
                key={opt}
                type="button"
                className={cls}
                disabled={answered !== null}
                onClick={() => handleAnswer(opt)}
              >
                <span className="quiz-opt-num">{idx + 1}</span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>

        {answered !== null && (
          <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Alert
              tone={isRight ? 'success' : 'danger'}
              title={isRight ? 'Точно в цель! +15 XP' : `Правильный ответ: ${currentQ.answer}`}
            >
              {currentQ.explanation}
            </Alert>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button variant="primary" className={isRight ? 'btn-brand-green' : undefined} onClick={handleNext}>
                {index + 1 === questions.length ? 'Показать итоги' : 'Дальше'} <span className="kbd">Enter</span>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
