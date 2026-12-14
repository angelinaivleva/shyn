import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Field, useToast } from '../design';
import { useAuth } from '../context/AuthContext';
import { validateRegister, hasErrors } from '../features/validation';
import { errorMessage, toFieldErrors } from '../features/errors';
import useTitle from '../routes/useTitle';

export default function Register() {
  useTitle('Register');
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [values, setValues] = useState({ displayName: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    // Role is never sent: the server always assigns HIKER.
    const clean = {
      displayName: values.displayName.trim(),
      email: values.email.trim(),
      password: values.password,
    };
    const errs = validateRegister(clean);
    setErrors(errs);
    if (hasErrors(errs)) return;
    setBusy(true);
    try {
      const user = await register(clean);
      toast.success(`Account created. Welcome, ${user.displayName}`);
      navigate('/trips', { replace: true });
    } catch (err) {
      setErrors(toFieldErrors(err));
      const msg = errorMessage(err);
      setFormError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="container stack" aria-labelledby="register-title">
      <p className="mono caption">BASE CAMP — NEW MEMBER</p>
      <h1 id="register-title" className="page-title">Register</h1>
      <form className="form" onSubmit={onSubmit} noValidate>
        {formError && (
          <p className="status-label" role="alert">
            {formError}
          </p>
        )}
        <Field label="Display name" name="displayName" autoComplete="name" value={values.displayName} onChange={onChange} error={errors.displayName} />
        <Field label="Email" name="email" type="email" autoComplete="email" value={values.email} onChange={onChange} error={errors.email} />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters, with a letter and a digit"
          value={values.password}
          onChange={onChange}
          error={errors.password}
        />
        <div className="row">
          <Button type="submit" loading={busy} disabled={busy}>
            Create account
          </Button>
          <Link to="/login">Already registered? Log in</Link>
        </div>
      </form>
    </section>
  );
}
