import { useEffect, useState, createContext } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';

import { user, gun } from './common/gun';
import { Toaster } from 'react-hot-toast';

import Navbar from './components/navbar.component';
import BottomNav from './components/BottomNav';
import ContactWidget from './components/ContactWidget';
import FeedPage from './pages/FeedPage';
import SearchPage from './pages/SearchPage'; // ✅ Correct casing
import UserAuthForm from './pages/userAuthForm.page';
import AdminProvider from './contexts/AdminContext';
import AdminDashboard from './components/admin/AdminDashboard';
import AdminPostList from './components/admin/AdminPostList';
import PostEditModal from './components/PostEditModal';
import PostCard from './components/PostCard';

import {
  storeInSession,
  lookInSessions,
  clearSession,
  logoutUser,
} from './common/session';

export const UserContext = createContext({
  userAuth: null,
  setUserAuth: () => {},
});

const App = () => {
  const [userAuth, setUserAuth] = useState(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  const isAuthRoute = ['/signin', '/signup'].includes(location.pathname);

  useEffect(() => {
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

    // Allow auth routes to load without user session
    if (isAuthRoute) {
      setLoading(false);
      return;
    }

    // Session already exists
    if (session?.access_token && session?.username) {
      setUserAuth(session);
      setLoading(false);
      return;
    }

    // Fallback to GUN recall
    user.recall({ localStorage: true });

    setTimeout(() => {
      const pub = user.is?.pub;
      if (!pub) {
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
          <Navbar />
          <BottomNav />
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
      <Toaster position="top-center" />
    </UserContext.Provider>
  );
};

export default App;
