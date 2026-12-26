/** Chooses whether charts count points, hours or tasks. The choice is kept in the address. */
import { Ruler } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useProjectView } from '../tasks/views/use-project-view.ts';
import { workMeasures } from '../tasks/views/view-search.ts';
import { ViewSelect } from '../tasks/views/view-select.tsx';

export function MeasureSelect() {
  const { t } = useTranslation();
  const { measure, change } = useProjectView();
  return (
    <ViewSelect
      label={t('sprints.measure')}
      icon={Ruler}
      value={measure}
      options={workMeasures.map((value) => ({ value, label: t(`sprints.measures.${value}`) }))}
      onChange={(value) => change({ measure: value })}
    />
  );
}
