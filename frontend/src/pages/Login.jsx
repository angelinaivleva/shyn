import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, Field, useToast } from '../design';
import { useAuth } from '../context/AuthContext';
import { validateLogin, hasErrors } from '../features/validation';
import { errorMessage, toFieldErrors } from '../features/errors';
import useTitle from '../routes/useTitle';

export default function Login() {
  useTitle('Log in');
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const clean = { email: values.email.trim(), password: values.password };
    const errs = validateLogin(clean);
    setErrors(errs);
    if (hasErrors(errs)) return;
    setBusy(true);
    try {
      const user = await login(clean.email, clean.password);
      toast.success(`Welcome back, ${user.displayName}`);
      navigate(location.state?.from || '/trips', { replace: true });
    } catch (err) {
      setErrors(toFieldErrors(err));
      const msg = err?.response?.status === 401 ? errorMessage(err, 'Invalid email or password') : errorMessage(err);
      setFormError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="container stack" aria-labelledby="login-title">
      <p className="mono caption">BASE CAMP — AUTHENTICATION</p>
      <h1 id="login-title" className="page-title">Log in</h1>
      <form className="form" onSubmit={onSubmit} noValidate>
        {formError && (
          <p className="status-label" role="alert">
            {formError}
          </p>
        )}
        <Field label="Email" name="email" type="email" autoComplete="email" value={values.email} onChange={onChange} error={errors.email} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" value={values.password} onChange={onChange} error={errors.password} />
        <div className="row">
          <Button type="submit" loading={busy} disabled={busy}>
            Log in
          </Button>
          <Link to="/register">No account? Register</Link>
        </div>
      </form>
    </section>
  );
}
