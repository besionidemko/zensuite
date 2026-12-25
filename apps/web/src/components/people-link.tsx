/** Way out of a dead end: a link to the People page. */
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '@zensuite/ui';

export function PeopleLink() {
  const { t } = useTranslation();
  return (
    <Link to="/people" className={buttonClasses()}>
      {t('states.goToPeople')}
    </Link>
  );
}
