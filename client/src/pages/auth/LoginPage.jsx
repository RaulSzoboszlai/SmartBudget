import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../../api';
import { Button, ErrorBox, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Completează emailul și parola.');
      return;
    }

    setLoading(true);
    try {
      await login(cleanEmail, password);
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

  return (
    <div className="min-h-screen flex items-center justify-center bg-white text-black px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold mb-8 text-center">SmartBudget</h1>

        <div className="border border-gray-400 p-6">
          <h2 className="text-lg font-semibold mb-5">Login</h2>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />

            <Input
              id="password"
              label="Parolă"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />

            <ErrorBox message={error} />

            <Button type="submit" disabled={loading} className="w-full">
              Login
            </Button>
          </form>

          <p className="text-sm text-center text-gray-600 mt-5">
            Nu ai cont?{' '}
            <Link to="/signup" className="text-black underline">
              Creează cont
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
