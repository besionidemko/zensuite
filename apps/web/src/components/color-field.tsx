/** Choice of one of the named colors for a project or label. */
import { useTranslation } from 'react-i18next';
import { colorNames, type ColorName } from '@zensuite/contracts';
import { Button, ColorDot, Picker } from '@zensuite/ui';

type ColorFieldProps = {
  label: string;
  value: ColorName;
  onChange: (color: ColorName) => void;
  /** Leaves the label out on screen where the context already gives it. */
  isLabelHidden?: boolean;
};

export function ColorField({ label, value, onChange, isLabelHidden = false }: ColorFieldProps) {
  const { t } = useTranslation();
  const options = colorNames.map((color) => ({
    value: color,
    label: t(`colors.${color}`),
    icon: <ColorDot color={color} />,
  }));
  return (
    <div className="flex flex-col items-start gap-1.5">
      {!isLabelHidden && (
        <span aria-hidden className="font-medium">
          {label}
        </span>
      )}
      <Picker
        label={label}
        options={options}
        selected={[value]}
        searchLabel={t('common.find')}
        emptyText={t('common.nothingFound')}
        onChange={onChange}
        trigger={
          <Button aria-label={t('tasks.fieldValue', { field: label, value: t(`colors.${value}`) })}>
            <ColorDot color={value} />
            {!isLabelHidden && t(`colors.${value}`)}
          </Button>
        }
      />
    </div>
  );
}
