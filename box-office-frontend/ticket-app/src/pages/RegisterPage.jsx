import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { errorMessage } from '../api/client';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const bind = (key) => ({
    className: 'input',
    required: true,
    value: form[key],
    onChange: (e) => setForm((current) => ({ ...current, [key]: e.target.value })),
  });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register(form.name.trim(), form.email, form.password);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Create account"
      subtitle="Register to book tickets."
      footer={<>Already registered? <Link to="/login" className="font-semibold text-accent underline">Log in</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        {error && <p role="alert" className="alert whitespace-pre-line">{error}</p>}
        <label className="block">
          <span className="label">Name</span>
          <input {...bind('name')} autoComplete="name" maxLength={100} />
        </label>
        <label className="block">
          <span className="label">Email</span>
          <input {...bind('email')} type="email" autoComplete="email" />
        </label>
        <label className="block">
          <span className="label">Password (8 to 72 characters)</span>
          <input {...bind('password')} type="password" autoComplete="new-password" minLength={8} maxLength={72} />
        </label>
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? 'Creating account...' : 'Register'}
        </button>
      </form>
    </AuthLayout>
  );
}
