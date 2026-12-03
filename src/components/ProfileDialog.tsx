import { Dialog, DialogContent } from '@/components/arc/dialog/dialog';
import { ConfirmMorph } from '@/components/arc/confirm-morph/confirm-morph';
import { AnimatedCounter } from '@/components/arc/animated-counter/animated-counter';
import { ACHIEVEMENTS, getRank, type UserProgress } from '@/lib/storage';
import { TERMS } from '@/data/terms';
import { ModuleIcon } from './ModuleIcon';

interface ProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  progress: UserProgress;
  onResetProgress: () => void;
}

export function ProfileDialog({ open, onOpenChange, progress, onResetProgress }: ProfileDialogProps) {
  const rank = getRank(progress.xp);
  const mastered = Object.keys(progress.mastered).length;
  const unlockedCount = Object.keys(progress.achievements).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Дневник читателя"
        description={`Звание: ${rank.title}. Достижений открыто: ${unlockedCount} из ${ACHIEVEMENTS.length}.`}
        className="profile-dialog-wide"
      >
        <div className="stats-trio">
          <div className="stat-box">
            <div className="stat-box-val" style={{ display: 'inline-flex', alignItems: 'baseline', gap: 5 }}>
              <AnimatedCounter value={progress.xp} />
              <span style={{ fontSize: 16 }}>XP</span>
            </div>
            <div className="stat-box-lbl">Опыт</div>
          </div>
          <div className="stat-box">
            <div className="stat-box-val">
              {mastered}/{TERMS.length}
            </div>
            <div className="stat-box-lbl">Терминов освоено</div>
          </div>
          <div className="stat-box">
            <div className="stat-box-val">{progress.streak} дн.</div>
            <div className="stat-box-lbl">Серия занятий</div>
          </div>
        </div>

        <div className="ach-grid">
          {ACHIEVEMENTS.map((a) => {
            const unlocked = !!progress.achievements[a.id];
            return (
              <div key={a.id} className={`ach-item ${unlocked ? 'is-unlocked' : ''}`}>
                <ModuleIcon name={a.icon} size={18} />
                <div>
                  <p className="ach-title">{a.title}</p>
                  <p className="ach-desc">{a.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 16,
            borderTop: '1px solid var(--border)',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Рекорд блица: {progress.stats.bestBlitzScore} · Рекорд пар:{' '}
            {progress.stats.bestMatchSec !== null ? `${progress.stats.bestMatchSec.toFixed(1)} с` : 'нет'}
          </span>

          <ConfirmMorph
            label="Сбросить прогресс"
            prompt="Сбросить всё?"
            confirmLabel="Сбросить"
            cancelLabel="Отмена"
            doneLabel="Сброшено"
            tone="danger"
            onConfirm={() => {
              onResetProgress();
            }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
