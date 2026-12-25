/** Way out of a dead end: a link to the first page. */
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '@zensuite/ui';

export function HomeLink() {
  const { t } = useTranslation();
  return (
    <Link to="/" className={buttonClasses()}>
      {t('states.goHome')}
    </Link>
  );
}
