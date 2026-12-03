import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { SearchField } from '@/components/arc/search-field/search-field';
import { ChipGroup } from '@/components/arc/chip-group/chip-group';
import { Button } from '@/components/arc/button/button';
import { MODULES } from '@/data/modules';
import { TERMS } from '@/data/terms';
import type { UserProgress } from '@/lib/storage';

const MOD_BY_ID = Object.fromEntries(MODULES.map((m) => [m.id, m]));

interface GlossaryViewProps {
  progress: UserProgress;
  onToggleMastered: (termId: string) => void;
  onJumpToTerm: (moduleId: string, termId: string) => void;
}

export function GlossaryView({ progress, onToggleMastered, onJumpToTerm }: GlossaryViewProps) {
  const [query, setQuery] = useState('');
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]);

  const masteredCount = Object.keys(progress.mastered).length;
  const hardCount = Object.keys(progress.hard).length;

  const chipOptions = useMemo(
    () => [
      { value: 'mastered', label: `Изучено (${masteredCount})` },
      { value: 'hard', label: `Сложные (${hardCount})` },
      ...MODULES.map((m) => ({ value: m.id, label: `${m.num}. ${m.shortTitle}` })),
    ],
    [hardCount, masteredCount]
  );

  const activeFilter = selectedFilters[0] ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TERMS.filter((t) => {
      if (activeFilter === 'mastered' && !progress.mastered[t.id]) return false;
      if (activeFilter === 'hard' && !progress.hard[t.id]) return false;
      if (activeFilter && MOD_BY_ID[activeFilter] && t.moduleId !== activeFilter) return false;
      if (!q) return true;
      return (
        t.term.toLowerCase().includes(q) ||
        t.definition.toLowerCase().includes(q) ||
        t.simple.toLowerCase().includes(q) ||
        t.example.toLowerCase().includes(q)
      );
    }).sort((a, b) => a.term.localeCompare(b.term, 'ru'));
  }, [activeFilter, progress.hard, progress.mastered, query]);

  return (
    <section className="section-pad" style={{ paddingTop: 36 }}>
      <div className="container">
        <h1 className="section-heading">Словарь всех 80 терминов</h1>
        <p className="section-sub" style={{ marginBottom: 22 }}>
          Мгновенный поиск по терминам, определениям и примерам из текстов.
        </p>

        <div style={{ maxWidth: 520, marginBottom: 16 }}>
          <SearchField
            label="Поиск по словарю"
            placeholder="Например: метафора, краегласие, Саша Чёрный, двоемирие..."
            value={query}
            onValueChange={setQuery}
          />
        </div>

        <ChipGroup
          label="Фильтры по главам и статусу"
          options={chipOptions}
          value={selectedFilters}
          onValueChange={setSelectedFilters}
          multiple={false}
        />

        <div className="glossary-list">
          {filtered.length > 0 ? (
            filtered.map((t) => {
              const mod = MOD_BY_ID[t.moduleId];
              const isDone = !!progress.mastered[t.id];
              return (
                <div key={t.id} className="glossary-row">
                  <div>
                    <h2 className="glossary-term">{t.term}</h2>
                    <div className="glossary-mod">
                      Глава {mod.num}: {mod.shortTitle}
                    </div>
                  </div>
                  <div>
                    <p className="glossary-def">{t.definition}</p>
                    <p className="glossary-simple">
                      <strong>Простыми словами:</strong> {t.simple}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <Button
                      variant={isDone ? 'primary' : 'secondary'}
                      size="sm"
                      className={isDone ? 'btn-brand-green' : undefined}
                      onClick={() => onToggleMastered(t.id)}
                    >
                      <Check size={15} strokeWidth={2} aria-hidden="true" />
                      {isDone ? 'Изучено' : 'Знаю'}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onJumpToTerm(t.moduleId, t.id)}>
                      В главу
                    </Button>
                  </div>
                </div>
              );
            })
          ) : (
            <p style={{ padding: '32px 0', color: 'var(--text-muted)' }}>
              По запросу «{query}» ничего не найдено.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
