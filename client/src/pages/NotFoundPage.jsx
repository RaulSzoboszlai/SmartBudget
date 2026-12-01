import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NotFoundPage() {
  const { isAuthenticated } = useAuth();
  const target = isAuthenticated ? '/dashboard' : '/login';
  const label = isAuthenticated ? 'Înapoi la Dashboard' : 'Înapoi la Login';

  return (
    <div className="min-h-screen bg-white text-black flex items-center justify-center px-6">
      <div className="border border-gray-400 p-8 max-w-sm w-full text-center space-y-4">
        <h1 className="text-2xl font-bold">404</h1>
        <p className="text-sm text-gray-600">Pagina căutată nu există.</p>
        <div>
          <Link
            to={target}
            className="inline-block bg-black text-white text-sm px-4 py-2 hover:bg-gray-800"
          >
            {label}
          </Link>
        </div>
      </div>
    </div>
  );
}
