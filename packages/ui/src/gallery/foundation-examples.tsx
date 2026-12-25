/** Gallery examples for color, type, avatars and badges. */
import { Avatar } from '../components/avatar.tsx';
import { Badge } from '../components/badge.tsx';
import { GallerySection } from './gallery-section.tsx';

const swatches = [
  ['Page', 'bg-surface-page'],
  ['Raised', 'bg-surface-raised'],
  ['Hover', 'bg-surface-hover'],
  ['Selected', 'bg-surface-selected'],
  ['Accent', 'bg-accent'],
  ['Danger', 'bg-danger'],
  ['Danger soft', 'bg-danger-soft'],
  ['Warning soft', 'bg-warning-soft'],
  ['Success soft', 'bg-success-soft'],
] as const;

export function FoundationExamples() {
  return (
    <>
      <GallerySection title="Color">
        {swatches.map(([name, className]) => (
          <div key={name} className="flex w-24 flex-col gap-1 text-sm">
            <span className={`h-12 rounded-md border border-line ${className}`} />
            {name}
          </div>
        ))}
      </GallerySection>
      <GallerySection title="Type">
        <div className="flex flex-col gap-2">
          <p className="text-xl font-semibold">Page title, 20px</p>
          <p className="text-lg font-semibold">Section title, 16px</p>
          <p className="tabular-nums">Body text, 14px. Figures line up: 1,204.50 and 9,871.25</p>
          <p className="text-sm text-ink-muted">Supporting text, 13px</p>
          <p className="text-xs text-ink-muted">Label, 12px</p>
        </div>
      </GallerySection>
      <GallerySection title="Avatars and badges">
        <Avatar fullName="Ana Prifti" />
        <Avatar fullName="Çlirim Duka" size="small" />
        <Avatar fullName="Arta" />
        <Badge>Neutral</Badge>
        <Badge tone="accent">Accent</Badge>
        <Badge tone="success">Success</Badge>
        <Badge tone="warning">Warning</Badge>
        <Badge tone="danger">Danger</Badge>
      </GallerySection>
    </>
  );
}
