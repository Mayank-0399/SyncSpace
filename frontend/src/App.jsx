import { useEffect, useState } from 'react';
import { apiFetch } from './api';
import { TOKEN_KEY } from './utils/constants';
import LoadingScreen from './components/common/LoadingScreen';
import AuthView from './components/auth/AuthView';
import ChatView from './components/chat/ChatView';

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('syncspace-theme');
    if (saved) return saved === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches || false;
  });

  useEffect(() => {
    localStorage.setItem('syncspace-theme', darkMode ? 'dark' : 'light');
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const toggleTheme = () => setDarkMode((prev) => !prev);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setTimeout(() => setBooting(false), 600);
      return;
    }

    apiFetch('/api/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => {
        setTimeout(() => setBooting(false), 600);
      });
  }, []);

  const logout = async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);

    if (token) {
      await apiFetch('/api/auth/logout', {
        method: 'POST',
        body: '{}',
      }).catch(() => {});
    }
  };

  if (booting) {
    return <LoadingScreen />;
  }

  return user ? (
    <ChatView user={user} onLogout={logout} darkMode={darkMode} onToggleTheme={toggleTheme} />
  ) : (
    <AuthView onAuthenticated={setUser} darkMode={darkMode} onToggleTheme={toggleTheme} />
  );
}
