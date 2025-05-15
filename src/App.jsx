import { useEffect, useState, createContext } from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/navbar.component';
import UserAuthForm from './pages/userAuthForm.page';
import Editor from './pages/editor.pages';
import { lookInSessions } from './common/session';
import { user } from './common/gun';
import BlogPostCard from './components/blog-post.component';
import HomePage from './pages/home.page';

export const UserContext = createContext({});

const App = () => {
  const [userAuth, setUserAuth] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sessionUser = lookInSessions('user');
    if (sessionUser) {
      setUserAuth(JSON.parse(sessionUser));
      setLoading(false);
    } else {
      user.recall({ sessionStorage: true });
      user.get('alias').once((alias) => {
        if (user.is && alias) {
          setUserAuth({
            username: alias,
            access_token: user.is.pub,
          });
        }
        setLoading(false);
      });
    }
  }, []);

  if (loading) return null; // or a loading spinner

  return (
    <UserContext.Provider value={{ userAuth, setUserAuth }}>
      <Routes>
        <Route path="/editor" element={<Editor />} />
        <Route path="/" element={<Navbar />}>
          <Route index element={<HomePage />} />
          <Route path="/blog/:id" element={<BlogPostCard />} />

          <Route path="/signin" element={<UserAuthForm type="sign-in" />} />
          <Route path="/signup" element={<UserAuthForm type="sign-up" />} />
        </Route>
      </Routes>
    </UserContext.Provider>
  );
};

export default App;
