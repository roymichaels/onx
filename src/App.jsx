import { useEffect, useState, createContext } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';

import Navbar from './components/navbar.component';
import UserAuthForm from './pages/userAuthForm.page';
import { lookInSessions, storeInSession } from './common/session';
import { user } from './common/gun';

import BlogPostCard from './components/blog-post.component';
import HomePage from './pages/home.page';
import AdminProvider from './contexts/AdminContext';
import AdminDashboard from './components/admin/AdminDashboard';
import AdminPostList from './components/admin/AdminPostList';
import PostEditModal from './components/PostEditModal';
import ContactWidget from './components/ContactWidget';

export const UserContext = createContext({});

const App = () => {
  const [userAuth, setUserAuth] = useState(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  const isAuthRoute = ['/signin', '/signup'].includes(location.pathname);

  // Service Worker registration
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

  // Auth boot logic
  useEffect(() => {
    let timeout;

    if (isAuthRoute) {
      setLoading(false);
      return;
    }

    const session = lookInSessions('user');

    const completeLogin = (alias) => {
      if (!alias) return setLoading(false);

      const pub = user.is?.pub;
      if (!pub) return setLoading(false);

      user.get('profile_img').once((profile_img) => {
        const profile = {
          username: alias,
          access_token: pub,
          profile_img: profile_img || '/default-profile.png',
        };
        storeInSession('user', profile);
        setUserAuth(profile);
        setLoading(false);
      });
    };

    if (session?.access_token && session?.username) {
      setUserAuth(session);
      setLoading(false);
    } else {
      // fallback if Gun recall doesn't work
      timeout = setTimeout(() => {
        if (!user.is) setLoading(false);
      }, 5000);

      user.recall({ sessionStorage: true });
      user.get('alias').once((alias) => {
        clearTimeout(timeout);
        completeLogin(alias);
      });
    }

    return () => clearTimeout(timeout);
  }, [location.pathname]);

  if (loading) {
    return (
      <div className="w-full h-screen flex items-center justify-center text-gray-500 text-xl">
        Loading...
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
          <Navbar />
          <ContactWidget />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/posts" element={<AdminPostList />} />
            <Route path="/editor" element={<PostEditModal />} />
            <Route path="/post/:id" element={<BlogPostCard />} />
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
