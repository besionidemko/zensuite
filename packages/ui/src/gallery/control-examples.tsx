/** Gallery examples for buttons and form controls. */
import { Plus, Settings } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../components/button.tsx';
import { Checkbox } from '../components/checkbox.tsx';
import { Field } from '../components/field.tsx';
import { IconButton } from '../components/icon-button.tsx';
import { SearchInput } from '../components/search-input.tsx';
import { SegmentedControl } from '../components/segmented-control.tsx';
import { Select } from '../components/select.tsx';
import { iconSize } from '../icon-size.ts';
import { GallerySection } from './gallery-section.tsx';

const fruits = [
  { value: 'apple', label: 'Apple' },
  { value: 'pear', label: 'Pear' },
  { value: 'plum', label: 'Plum' },
] as const;
type Fruit = (typeof fruits)[number]['value'];

const variants = ['primary', 'secondary', 'quiet', 'danger'] as const;

function ButtonExamples() {
  return (
    <GallerySection title="Buttons">
      {variants.map((variant) => (
        <div key={variant} className="flex flex-col items-start gap-2">
          <Button variant={variant}>Default</Button>
          <Button variant={variant} icon={<Plus aria-hidden size={iconSize.small} />}>
            With icon
          </Button>
          <Button variant={variant} isBusy>
            Busy
          </Button>
          <Button variant={variant} disabled>
            Disabled
          </Button>
        </div>
      ))}
      <IconButton label="Settings" icon={<Settings aria-hidden size={iconSize.medium} />} />
      <IconButton
        label="Settings, disabled"
        disabled
        icon={<Settings aria-hidden size={iconSize.medium} />}
      />
    </GallerySection>
  );
}

export function ControlExamples() {
  const [fruit, setFruit] = useState<Fruit>('apple');
  const [search, setSearch] = useState('');
  const [isChecked, setIsChecked] = useState(true);

  return (
    <>
      <ButtonExamples />
      <GallerySection title="Form controls">
        <div className="flex w-72 flex-col gap-4">
          <SearchInput label="Search fruit" value={search} onValueChange={setSearch} />
          <Field label="Select" help="Help text explains the choice.">
            {(control) => (
              <Select {...control} value={fruit} options={fruits} onValueChange={setFruit} />
            )}
          </Field>
          <Field label="Select with error" error="Pick a fruit that is in season.">
            {(control) => (
              <Select {...control} value={fruit} options={fruits} onValueChange={setFruit} />
            )}
          </Field>
          <Field label="Disabled select">
            {(control) => (
              <Select
                {...control}
                disabled
                value={fruit}
                options={fruits}
                onValueChange={setFruit}
              />
            )}
          </Field>
        </div>
        <div className="flex w-72 flex-col gap-4">
          <SegmentedControl
            label="Segmented control"
            value={fruit}
            options={fruits}
            onValueChange={setFruit}
          />
          <Checkbox
            label="Checkbox"
            description="A line that explains it."
            checked={isChecked}
            onCheckedChange={setIsChecked}
          />
          <Checkbox label="Disabled" checked disabled onCheckedChange={setIsChecked} />
        </div>
      </GallerySection>
    </>
  );
}
