import React from 'react';
import { BrowserRouter as Router, matchPath, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import NotificationToast from './components/ui/NotificationToast';
import AppRoutes from './routes/AppRoutes';
import ChatWidget from './components/common/ChatWidget';

function GlobalOverlays() {
  const { pathname } = useLocation();
  if (matchPath('/apoyo', pathname) || matchPath('/admin/confidential-cases', pathname)) return null;
  return (
    <>
      <NotificationToast />
      <ChatWidget />
      <Toaster position="top-right" toastOptions={{ className: 'glass-premium rounded-xl text-sm font-semibold' }} />
    </>
  );
}

function App() {
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem('us_settings');
      if (saved) {
        const { appearance } = JSON.parse(saved);
        if (appearance?.theme === 'Oscuro' || (appearance?.theme === 'Sistema' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
          document.documentElement.classList.add('dark');
        }
        if (appearance?.reduceAnimations) {
          document.documentElement.style.setProperty('--animate-duration', '0s');
        }
      }
    } catch (e) {
      // Ignorado para evitar logs en consola
    }
  }, []);

  return (
    <Router>
      <AuthProvider>
        <NotificationProvider>
          <AppRoutes />
          <GlobalOverlays />
        </NotificationProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
