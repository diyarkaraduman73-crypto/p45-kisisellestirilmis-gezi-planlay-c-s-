import { useEffect, useRef } from 'react';
import { AuthProvider } from './auth/AuthContext.jsx';
import { useRoute } from './hooks/useRoute.js';
import NavBar from './components/NavBar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import MyTripsPage from './pages/MyTripsPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import PlannerPage from './pages/PlannerPage.jsx';
import TripDetailPage from './pages/TripDetailPage.jsx';
import SharedTripPage from './pages/SharedTripPage.jsx';
import TripSummaryPage from './pages/TripSummaryPage.jsx';

// Sayfa → erişim kuralı tablosu
function Router() {
  const { path } = useRoute();
  // Parametreli sayfalar: #/rota/12, #/rota/12/ozet, #/paylasim/AbC123, #/paylasim/AbC123/ozet
  const [, section, param, sub] = path.split('/');
  if (section === 'rota' && param) {
    return (
      <ProtectedRoute roles={['gezgin', 'yonetici']}>
        {sub === 'ozet' ? <TripSummaryPage id={param} /> : <TripDetailPage id={param} />}
      </ProtectedRoute>
    );
  }
  if (section === 'paylasim' && param) { // herkese açık
    return sub === 'ozet' ? <TripSummaryPage code={param} /> : <SharedTripPage code={param} />;
  }
  switch (path) {
    case '/giris':
      return <LoginPage />;
    case '/kayit':
      return <RegisterPage />;
    case '/rotalarim':
      return <ProtectedRoute roles={['gezgin', 'yonetici']}><MyTripsPage /></ProtectedRoute>;
    case '/planla':
      return <ProtectedRoute roles={['gezgin', 'yonetici']}><PlannerPage /></ProtectedRoute>;
    case '/profil':
      return <ProtectedRoute roles={['gezgin', 'yonetici']}><ProfilePage /></ProtectedRoute>;
    case '/yonetim':
      return <ProtectedRoute roles={['yonetici']}><AdminPage /></ProtectedRoute>;
    default:
      return <HomePage />;
  }
}

// Hafta 14 (erişilebilirlik): her sayfanın kendi başlığı olsun (sekme adı, ekran okuyucu, geçmiş)
const TITLES = {
  '/': 'Keşfet', '/giris': 'Giriş yap', '/kayit': 'Kayıt ol', '/rotalarim': 'Rotalarım',
  '/planla': 'Rota planla', '/profil': 'Profilim', '/yonetim': 'Yönetim',
};
export function pageTitle(path) {
  const [, section, param, sub] = path.split('/');
  if (section === 'rota' && param) return sub === 'ozet' ? 'Gezi özeti' : 'Rota';
  if (section === 'paylasim' && param) return sub === 'ozet' ? 'Paylaşılan gezi özeti' : 'Paylaşılan rota';
  return TITLES[path] ?? 'Keşfet';
}

// Sayfa değişince başlığı güncelle ve odağı içeriğin başına taşı: klavye ve ekran okuyucu kullanıcısı
// menüde kalmaz, yeni sayfanın başından okumaya devam eder (tek sayfalı uygulamalarda sık atlanan bir sorun).
function useRouteAnnouncer() {
  const { path } = useRoute();
  const prev = useRef(path); // ilk yüklemede odak taşınmaz (StrictMode'da efekt iki kez çalışsa da)
  useEffect(() => {
    document.title = `${pageTitle(path)} · Gezi Planlayıcı`;
    if (prev.current === path) return;
    prev.current = path;
    document.getElementById('ana-icerik')?.focus({ preventScroll: false });
  }, [path]);
}

export default function App() {
  useRouteAnnouncer();
  return (
    <AuthProvider>
      <a className="skip-link" href="#ana-icerik" onClick={(e) => { e.preventDefault(); document.getElementById('ana-icerik')?.focus(); }}>
        İçeriğe geç
      </a>
      <NavBar />
      <div id="ana-icerik" tabIndex={-1} className="content-root">
        <Router />
      </div>
    </AuthProvider>
  );
}
