import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, auth } from '../../api';
import { Button, ErrorBox, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignUpPage() {
  const navigate = useNavigate();
  const { verify } = useAuth();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  function clearFieldError(field) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function handleStep1Submit(e) {
    e.preventDefault();
    setError('');
    setResendMessage('');

    const cleanEmail = email.trim();
    const errors = {};

    if (!EMAIL_RE.test(cleanEmail)) {
      errors.email = 'Adresa de email nu este validă.';
    }
    if (password.length < 8) {
      errors.password = 'Parola trebuie să aibă minim 8 caractere.';
    }
    if (confirmPassword !== password) {
      errors.confirmPassword = 'Parolele nu coincid.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setLoading(true);
    try {
      await auth.register({ email: cleanEmail, password });
      setEmail(cleanEmail);
      setStep(2);
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.fields || {});
        setError(err.message);
      } else {
        setError('A apărut o eroare. Încearcă din nou.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleStep2Submit(e) {
    e.preventDefault();
    setError('');
    setResendMessage('');

    const cleanCode = code.trim();
    if (!cleanCode) {
      setError('Introdu codul de verificare.');
      return;
    }

    setLoading(true);
    try {
      await verify(email.trim(), cleanCode);
      navigate('/dashboard');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('A apărut o eroare. Încearcă din nou.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResendCode() {
    setError('');
    setResendMessage('');
    setResending(true);
    try {
      await auth.resendCode({ email: email.trim() });
      setResendMessage('Cod retrimis');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Nu s-a putut retrimite codul.');
      }
    } finally {
      setResending(false);
    }
  }

  function handleBack() {
    setError('');
    setFieldErrors({});
    setResendMessage('');
    setCode('');
    setStep(1);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white text-black px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold mb-8 text-center">SmartBudget</h1>

        {step === 1 ? (
          <div className="border border-gray-400 p-6">
            <h2 className="text-lg font-semibold">Creează cont</h2>
            <p className="text-sm text-gray-600 mb-5">Pasul 1 din 2</p>

            <form onSubmit={handleStep1Submit} noValidate className="space-y-4">
              <Input
                id="email"
                label="Email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                error={fieldErrors.email}
                disabled={loading}
              />

              <Input
                id="password"
                label="Parolă"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError('password');
                }}
                hint="Minim 8 caractere"
                error={fieldErrors.password}
                disabled={loading}
              />

              <Input
                id="confirmPassword"
                label="Confirmă parola"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  clearFieldError('confirmPassword');
                }}
                error={fieldErrors.confirmPassword}
                disabled={loading}
              />

              <ErrorBox message={error} />

              <Button type="submit" disabled={loading} className="w-full">
                Creează cont
              </Button>
            </form>

            <p className="text-sm text-center text-gray-600 mt-5">
              Ai deja cont?{' '}
              <Link to="/login" className="text-black underline">
                Login
              </Link>
            </p>
          </div>
        ) : (
          <div className="border border-gray-400 p-6">
            <h2 className="text-lg font-semibold">Verifică emailul</h2>
            <p className="text-sm text-gray-600 mb-5">
              Pasul 2 din 2. Am trimis un cod de 6 cifre la{' '}
              <span className="text-black">{email}</span>
            </p>

            <form onSubmit={handleStep2Submit} noValidate className="space-y-4">
              <Input
                id="code"
                label="Cod de verificare"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="______"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="text-center text-xl tracking-widest"
                hint="Codul expiră în 10 minute"
                disabled={loading}
              />

              <ErrorBox message={error} />

              <Button type="submit" disabled={loading} className="w-full">
                Verifică și activează contul
              </Button>
            </form>

            <div className="flex justify-between text-sm mt-5">
              <Button
                variant="link"
                onClick={handleBack}
                disabled={loading || resending}
                className="text-gray-600"
              >
                Înapoi
              </Button>
              <Button
                variant="link"
                onClick={handleResendCode}
                disabled={loading || resending}
                className="text-black"
              >
                Trimite alt cod
              </Button>
            </div>

            {resendMessage && (
              <p className="text-xs text-gray-600 mt-2 text-right">{resendMessage}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
