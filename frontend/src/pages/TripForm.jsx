import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, ElevationLine, ErrorState, Field, Loader, Select, useToast } from '../design';
import { createTrip, getTrip, updateTrip } from '../api/trips';
import { useAuth } from '../context/AuthContext';
import { REGIONS, almatyToday, hasErrors, parseProfile, validateTrip } from '../features/validation';
import { errorMessage, statusOf, toFieldErrors } from '../features/errors';
import useTitle from '../routes/useTitle';
import { useI18n } from '../i18n';
import NotFound from './NotFound';

const EMPTY = {
  title: '',
  region: '',
  description: '',
  startDate: '',
  difficulty: '3',
  distanceKm: '',
  elevationGainM: '',
  maxAltitudeM: '',
  maxParticipants: '10',
  meetingPoint: '',
  elevationProfile: '',
};

const DIFFICULTY = [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} / 5` }));

const toForm = (t) => ({
  title: t.title || '',
  region: t.region || '',
  description: t.description || '',
  startDate: t.startDate || '',
  difficulty: t.difficulty != null ? String(t.difficulty) : '3',
  distanceKm: t.distanceKm != null ? String(t.distanceKm) : '',
  elevationGainM: t.elevationGainM != null ? String(t.elevationGainM) : '',
  maxAltitudeM: t.maxAltitudeM != null ? String(t.maxAltitudeM) : '',
  maxParticipants: t.maxParticipants != null ? String(t.maxParticipants) : '',
  meetingPoint: t.meetingPoint || '',
  elevationProfile: (t.elevationProfile || []).join(','),
});

const num = (v) => (String(v).trim() === '' ? null : Number(v));

function toRequest(v) {
  const profile = parseProfile(v.elevationProfile) || [];
  return {
    title: v.title.trim(),
    region: v.region.trim(),
    description: v.description.trim(),
    startDate: v.startDate,
    difficulty: Number(v.difficulty),
    distanceKm: num(v.distanceKm),
    elevationGainM: num(v.elevationGainM),
    maxAltitudeM: num(v.maxAltitudeM),
    maxParticipants: Number(v.maxParticipants),
    meetingPoint: v.meetingPoint.trim(),
    elevationProfile: profile.length ? profile.join(',') : null,
  };
}

export default function TripForm() {
  const { id } = useParams();
  const editing = id !== undefined;
  const { t } = useI18n();
  useTitle(editing ? t('form.editTitle') : t('form.newTitle'));
  const { user, isRole } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [load, setLoad] = useState({ loading: editing, error: null, trip: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!editing) return undefined;
    let active = true;
    setLoad({ loading: true, error: null, trip: null });
    if (!/^\d+$/.test(id)) {
      setLoad({ loading: false, error: { response: { status: 404 } }, trip: null });
      return undefined;
    }
    getTrip(id)
      .then((t) => {
        if (!active) return;
        setValues(toForm(t));
        setLoad({ loading: false, error: null, trip: t });
      })
      .catch((err) => active && setLoad({ loading: false, error: err, trip: null }));
    return () => {
      active = false;
    };
  }, [editing, id, attempt]);

  const regionOptions = useMemo(() => {
    const list = REGIONS.includes(values.region) || !values.region ? REGIONS : [...REGIONS, values.region];
    return [{ value: '', label: t('form.chooseRegion') }, ...list.map((r) => ({ value: r, label: r }))];
  }, [values.region, t]);

  const preview = useMemo(() => {
    const p = parseProfile(values.elevationProfile);
    return p && p.length >= 2 && p.length <= 40 && p.every((n) => n <= 8000) ? p : null;
  }, [values.elevationProfile]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const errs = validateTrip(values, { today: almatyToday() });
    setErrors(errs);
    if (hasErrors(errs)) {
      setFormError(t('form.fixFields'));
      return;
    }
    setBusy(true);
    try {
      const body = toRequest(values);
      const saved = editing ? await updateTrip(id, body) : await createTrip(body);
      toast.success(editing ? t('form.updated') : t('form.created'));
      navigate(`/trips/${saved.id}`);
    } catch (err) {
      const fe = toFieldErrors(err);
      setErrors(fe);
      const msg = errorMessage(err);
      setFormError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  if (load.loading) return <Loader label={t('form.loading')} />;
  if (load.error && statusOf(load.error) === 404) return <NotFound message={t('form.notFound')} />;
  if (load.error) {
    return (
      <div className="container">
        <ErrorState title={t('form.loadError')} message={errorMessage(load.error)} onRetry={() => setAttempt((a) => a + 1)} />
      </div>
    );
  }
  if (editing && load.trip && user && load.trip.guide?.id !== user.id) {
    return (
      <section className="container stack">
        <p className="mono caption">{t('form.error403')}</p>
        <h1 className="page-title">{t('form.notYours')}</h1>
        <p>{isRole('ADMIN') ? t('form.onlyGuideAdmin') : t('form.onlyGuide')}</p>
        <p>
          <Link to="/studio">{t('form.backToStudio')}</Link>
        </p>
      </section>
    );
  }

  return (
    <section className="container stack" aria-labelledby="tripform-title">
      <p className="mono caption">{editing ? t('form.editingEyebrow', { title: load.trip?.title?.toUpperCase() ?? '' }) : t('form.newEyebrow')}</p>
      <h1 id="tripform-title" className="page-title">
        {editing ? t('form.editTitle') : t('form.newTitle')}
      </h1>
      <form className="form" onSubmit={onSubmit} noValidate>
        {formError && (
          <p className="status-label" role="alert">
            {formError}
          </p>
        )}
        <Field label={t('form.title')} name="title" value={values.title} onChange={onChange} error={errors.title} required maxLength={120} />
        <div className="form__row">
          <Select label={t('form.region')} name="region" value={values.region} onChange={onChange} options={regionOptions} error={errors.region} required />
          <Field label={t('form.startDate')} name="startDate" type="date" min={almatyToday()} value={values.startDate} onChange={onChange} error={errors.startDate} required />
        </div>
        <Field label={t('form.description')} name="description" as="textarea" rows={5} value={values.description} onChange={onChange} error={errors.description} maxLength={2000} />
        <div className="form__row">
          <Select label={t('form.difficulty')} name="difficulty" value={values.difficulty} onChange={onChange} options={DIFFICULTY} error={errors.difficulty} />
          <Field label={t('form.maxParticipants')} name="maxParticipants" type="number" min={1} max={100} inputMode="numeric" value={values.maxParticipants} onChange={onChange} error={errors.maxParticipants} required />
        </div>
        <div className="form__row">
          <Field label={t('form.distance')} name="distanceKm" type="number" min={0} max={200} step="0.1" value={values.distanceKm} onChange={onChange} error={errors.distanceKm} />
          <Field label={t('form.elevationGain')} name="elevationGainM" type="number" min={0} max={9000} value={values.elevationGainM} onChange={onChange} error={errors.elevationGainM} />
          <Field label={t('form.maxAltitude')} name="maxAltitudeM" type="number" min={0} max={8000} value={values.maxAltitudeM} onChange={onChange} error={errors.maxAltitudeM} />
        </div>
        <Field label={t('form.meetingPoint')} name="meetingPoint" value={values.meetingPoint} onChange={onChange} error={errors.meetingPoint} maxLength={200} />
        <Field
          label={t('form.elevationProfile')}
          name="elevationProfile"
          hint={t('form.profileHint')}
          value={values.elevationProfile}
          onChange={onChange}
          error={errors.elevationProfile}
        />
        <div aria-live="polite">
          {preview ? (
            <ElevationLine profile={preview} height={120} label={t('form.previewLabel')} />
          ) : (
            <p className="caption">{t('form.previewEmpty')}</p>
          )}
        </div>
        <div className="row">
          <Button type="submit" loading={busy} disabled={busy}>
            {editing ? t('form.save') : t('form.create')}
          </Button>
          <Link to={editing ? `/trips/${id}` : '/studio'}>{t('form.cancel')}</Link>
        </div>
      </form>
    </section>
  );
}
