import { useEffect, useState, createContext } from 'react';
import { Routes, Route } from 'react-router-dom';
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

export const UserContext = createContext({});

const App = () => {
  const [userAuth, setUserAuth] = useState(() => {
    const stored = lookInSessions('user');
    return stored || {};
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user.is) return;

    const sessionUser = lookInSessions('user');
    if (sessionUser && sessionUser.access_token) {
      setUserAuth(sessionUser);
    } else {
      user.recall({ sessionStorage: true });
      user.get('alias').on((alias) => {
        if (user.is && alias) {
          setUserAuth({
            username: alias,
            access_token: user.is.pub,
            profile_img: user.is.profile_img || '', // fallback, safe
          });
        }
        setLoading(false);
      });
    }
    setLoading(false);
  }, [user.is]);

  if (loading) return null; // spinner/loader for prod

  return (
    <UserContext.Provider value={{ userAuth, setUserAuth }}>
      <AdminProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/posts" element={<AdminPostList />} />

          <Route path="/editor" element={<PostEditModal />} />
          <Route path="/" element={<Navbar />}>
            <Route index element={<HomePage />} />
            <Route path="/post/:id" element={<BlogPostCard />} />
            <Route
              path="/signin"
              element={<UserAuthForm key="signin" type="sign-in" />}
            />
            <Route
              path="/signup"
              element={<UserAuthForm key="signup" type="sign-up" />}
            />
          </Route>
        </Routes>
      </AdminProvider>
    </UserContext.Provider>
  );
};

export default App;
