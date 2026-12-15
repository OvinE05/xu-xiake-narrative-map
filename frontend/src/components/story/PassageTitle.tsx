import { ArrowRight, SkipForward } from 'lucide-react';
import type { Passage } from '../../state/journey';

interface Props {
  passage: Passage;
  returning: boolean;
  onSkip: () => void;
}

export function PassageTitle({ passage, returning, onSkip }: Props) {
  const from = passage.from.properties;
  const to = passage.to.properties;
  const departure = from.ancientName.split('（')[0];
  const arrival = returning ? '江阴归里' : to.ancientName.split('（')[0];
  return (
    <div className="route-caption" data-paused={passage.pausedAt !== undefined}>
      <div className="route-slip" role="status">
        <span className="route-year">{returning ? '1640' : to.year}</span>
        <span className="route-stop">{departure}</span>
        <ArrowRight size={20} aria-hidden="true" />
        <strong className="route-stop">{arrival}</strong>
        <button type="button" aria-label="跳过行进动画" title="直达本站" onClick={onSkip}>
          <SkipForward size={15} />
        </button>
      </div>
    </div>
  );
}
