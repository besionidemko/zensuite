/** Gallery examples for named colors, pickers and the side panel. */
import { useState } from 'react';
import { Button } from '../components/button.tsx';
import { ColorDot, type DotColor } from '../components/color-dot.tsx';
import { Meter } from '../components/meter.tsx';
import { Picker } from '../components/picker.tsx';
import { SidePanel } from '../components/side-panel.tsx';
import { TextArea, TextInput } from '../components/text-input.tsx';
import { GallerySection } from './gallery-section.tsx';

const colors: DotColor[] = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple'];
const colorOptions = colors.map((color) => ({
  value: color,
  label: color,
  icon: <ColorDot color={color} />,
}));

export function WorkExamples() {
  const [single, setSingle] = useState<DotColor>('teal');
  const [several, setSeveral] = useState<DotColor[]>(['blue']);
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  return (
    <>
      <GallerySection title="Named colors">
        {colors.map((color) => (
          <span key={color} className="inline-flex items-center gap-2">
            <ColorDot color={color} />
            {color}
          </span>
        ))}
      </GallerySection>
      <GallerySection title="Meters">
        <div className="flex w-60 flex-col gap-3">
          <Meter label="Half used" value={4} maximum={8} valueText="4h of 8h" />
          <Meter label="Over the limit" value={9} maximum={8} valueText="9h of 8h" />
        </div>
      </GallerySection>
      <GallerySection title="Pickers, text fields and side panel">
        <Picker
          label="Color"
          trigger={<Button>One: {single}</Button>}
          options={colorOptions}
          selected={[single]}
          searchLabel="Find a color"
          emptyText="No color matches"
          onChange={setSingle}
        />
        <Picker
          isMultiple
          label="Colors"
          trigger={<Button>Several: {several.length}</Button>}
          options={colorOptions}
          selected={several}
          searchLabel="Find a color"
          emptyText="No color matches"
          onChange={setSeveral}
        />
        <TextInput aria-label="One line" className="max-w-60" defaultValue="One line" />
        <TextArea aria-label="Several lines" className="max-w-60" defaultValue="Several lines" />
        <Button onClick={() => setIsPanelOpen(true)}>Open side panel</Button>
        {isPanelOpen && (
          <SidePanel title="Side panel" onClose={() => setIsPanelOpen(false)}>
            <div className="flex items-center justify-between p-4">
              <p>Side panel content</p>
              <Button onClick={() => setIsPanelOpen(false)}>Close</Button>
            </div>
          </SidePanel>
        )}
      </GallerySection>
    </>
  );
}
