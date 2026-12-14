import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';
import useTitle from '../routes/useTitle';

export default function NotFound({ message }) {
  const { t } = useI18n();
  useTitle(t('common.nfTitle'));
  return (
    <section className="container stack" aria-labelledby="nf-title">
      <p className="mono caption">{t('common.nfEyebrow')}</p>
      <h1 id="nf-title" className="display big-number">404</h1>
      <p>{message ?? t('common.nfMessage')}</p>
      <p>
        <Link to="/trips" className="btn">
          {t('common.backToTrips')}
        </Link>
      </p>
    </section>
  );
}
