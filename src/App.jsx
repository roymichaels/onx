import { useEffect, useState, createContext } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/navbar.component';
import UserAuthForm from './pages/userAuthForm.page';
import { lookInSessions } from './common/session';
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

  useEffect(() => {
    let timeout;
    if (isAuthRoute) {
      setLoading(false);
      return;
    }

    const stored = lookInSessions('user');
    if (stored?.access_token) {
      setUserAuth(stored);
      setLoading(false);
      return;
    }

    // Fallback: Timeout after 5s if GUN fails
    timeout = setTimeout(() => {
      setLoading(false);
    }, 5000);

    if (!user.is) user.recall({ sessionStorage: true });

    user.get('alias').once((alias) => {
      clearTimeout(timeout);
      if (alias) {
        setUserAuth({
          username: alias,
          access_token: user.is.pub,
          profile_img: user.is.profile_img || '/default-profile.png',
        });
      }
      setLoading(false);
    });

    return () => clearTimeout(timeout);
  }, [location.pathname]);

  if (loading) {
    return (
      <div className="w-full h-screen flex items-center justify-center text-gray-500 text-xl">
        Loading...
      </div>
    );
  }

  // Force redirect after loading if not authenticated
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
