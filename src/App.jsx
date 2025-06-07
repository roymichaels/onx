import { useEffect, useState, createContext } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';

import Navbar from './components/navbar.component';
import UserAuthForm from './pages/userAuthForm.page';
import { lookInSessions, storeInSession } from './common/session';
import { user, gun } from './common/gun';

import FeedPage from './pages/FeedPage';
import AdminProvider from './contexts/AdminContext';
import AdminDashboard from './components/admin/AdminDashboard';
import AdminPostList from './components/admin/AdminPostList';
import PostEditModal from './components/PostEditModal';
import ContactWidget from './components/ContactWidget';
import PostCard from './components/PostCard';
import BottomNav from './components/BottomNav';
import SearchPage from './pages/search.page';

export const UserContext = createContext({
  userAuth: null,
  setUserAuth: () => {},
  isAdmin: false,
  isSuperAdmin: false,
  isVerified: false,
});

const App = () => {
  const [userAuth, setUserAuth] = useState(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  const isAuthRoute = ['/signin', '/signup'].includes(location.pathname);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw.js')
          .then((reg) => console.log('✅ Service worker registered:', reg))
          .catch((err) => console.error('❌ SW registration failed:', err));
      });
    }
  }, []);

  useEffect(() => {
    let timeout;

    const session = lookInSessions('user');

    const completeLogin = (alias, pub, userData) => {
      const profile = {
        username: alias,
        access_token: pub,
        profile_img: userData?.avatar || '',
        isSuperAdmin: userData?.isSuperAdmin || false,
        isVerified: userData?.isVerified || false,
        role: userData?.role || 'user',
        orders: userData?.orders || [],
      };
      storeInSession('user', profile);
      setUserAuth(profile);
      setLoading(false);
    };

    if (isAuthRoute) {
      setLoading(false);
      return;
    }

    // Case: session exists in localStorage
    if (session?.access_token && session?.username) {
      setUserAuth(session);
      setLoading(false);
      return;
    }

    // Case: no session, try recalling
    timeout = setTimeout(() => {
      if (!user.is) setLoading(false);
    }, 5000);

    user.recall({ localStorage: true });

    setTimeout(() => {
      if (!user.is?.pub) {
        console.warn('🔒 Not authenticated, resetting...');
        user.leave();
        setLoading(false);
        return;
      }

      user.get('alias').once((alias) => {
        if (!alias) {
          user.leave();
          setLoading(false);
          return;
        }

        const pub = user.is.pub;
        gun
          .get('user')
          .get(pub)
          .get('profile')
          .once((userData) => {
            if (!userData) {
              user.leave();
              setLoading(false);
              return;
            }
            completeLogin(alias, pub, userData);
          });
      });
    }, 300);

    return () => clearTimeout(timeout);
  }, [location.pathname]);

  if (loading) {
    return (
      <div className="w-full h-screen flex items-center justify-center text-gray-500 text-xl">
        טוען...
      </div>
    );
  }

  if (!userAuth && !isAuthRoute) {
    return <Navigate to="/signin" replace />;
  }

  return (
    <UserContext.Provider value={{ userAuth, setUserAuth }}>
      {userAuth ? (
        <AdminProvider>
          <BottomNav />
          <Navbar />
          <ContactWidget />
          <Routes>
            <Route path="/" element={<FeedPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/feed" element={<FeedPage />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/posts" element={<AdminPostList />} />
            <Route path="/editor" element={<PostEditModal />} />
            <Route path="/post/:id" element={<PostCard />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </AdminProvider>
      ) : (
        <Routes>
          <Route
            path="/signin"
            element={<UserAuthForm key="signin" type="sign-in" />}
          />
          <Route
            path="/signup"
            element={<UserAuthForm key="signup" type="sign-up" />}
          />
          <Route path="*" element={<Navigate to="/signin" replace />} />
        </Routes>
      )}
    </UserContext.Provider>
  );
};

export default App;
