import { useContext, useState, useEffect } from 'react';
import PostEditModal from './PostEditModal';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

import logo from '../imgs/logo.png';
import { Link, Outlet } from 'react-router-dom';
import { UserContext } from '../App';
import { user } from '../common/gun';
import UserNavigationPanel from './user-navigation.component';
import AnimationWrapper from '../common/page-animation';

const Navbar = () => {
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [searchBoxVisibility, setSearchBoxVisibility] = useState(false);
  const [userNavPanel, setUserNavPanel] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isStorePostlistUser, setIsStorePostlistUser] = useState(false);
  function stringToColor(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue = Math.abs(hash) % 360;
    return `hsl(${hue}, 70%, 60%)`;
  }

  const ADMIN_USERNAMES = import.meta.env.VITE_ADMIN_USERNAMES.split(',').map(
    (username) => username.trim()
  ); // Parse admin usernames from .env
  const STORE_POSTLIST_USERNAME = import.meta.env.VITE_STORE_POSTLIST_USERNAME; // Store postlist username from .env

  const {
    userAuth: { username, access_token, profile_img } = {}, // fallback to empty object to avoid destructure errors
  } = useContext(UserContext);

  const navigate = useNavigate();

  useEffect(() => {
    user.get('alias').on((alias) => {
      if (!alias) {
        console.error('Alias not found in Gun.js');
        return;
      }

      console.log('Logged-in alias:', alias); // Debugging alias
      console.log('Admin Usernames:', ADMIN_USERNAMES); // Debugging admin usernames

      // Normalize alias and admin usernames for case-insensitive comparison
      const normalizedAlias = alias.toLowerCase();
      const normalizedAdminUsernames = ADMIN_USERNAMES.map((username) =>
        username.toLowerCase()
      );

      if (normalizedAdminUsernames.includes(normalizedAlias)) {
        setIsAdmin(true);
      } else {
        setIsAdmin(false);
      }

      if (normalizedAlias === STORE_POSTLIST_USERNAME.toLowerCase()) {
        setIsStorePostlistUser(true);
      } else {
        setIsStorePostlistUser(false);
      }
    });
  }, [ADMIN_USERNAMES, STORE_POSTLIST_USERNAME]);

  useEffect(() => {
    console.log('isAdmin:', isAdmin);
    console.log('isStorePostlistUser:', isStorePostlistUser);
  }, [isAdmin, isStorePostlistUser]);

  const handleUserNavPanel = () => setUserNavPanel((currentVal) => !currentVal);
  const handleBlur = () => setTimeout(() => setUserNavPanel(false), 200);

  const handleCreateSave = (newpost) => {
    toast.success('post created successfully');
    setShowCreateModal(false);
    navigate(`/post/${newpost.post_id}`);
  };

  return (
    <>
      <nav className="navbar z-30 ">
        <Link to="/" className="flex-none w-32 ">
          <img src={logo} className="w-32 md:mx-6" alt="Logo" />
        </Link>

        {access_token ? (
          <>
            <div className="flex items-center gap-3 md:gap-6 ml-auto">
              {isAdmin && (
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="items-center flex justify-center"
                  title="Create Post"
                >
                  <i className="fi fi-rr-file-edit text-2xl"></i>
                </button>
              )}

              <div
                className="relative"
                onClick={handleUserNavPanel}
                onBlur={handleBlur}
              >
                <button className="w-12 h-12 mt-1">
                  {profile_img ? (
                    <img
                      src={profile_img}
                      alt="profile img"
                      className="w-full h-full object-cover rounded-full"
                    />
                  ) : (
                    <div
                      className="w-full h-full rounded-full flex items-center justify-center text-white font-bold text-xl uppercase"
                      style={{
                        backgroundColor: stringToColor(user?.is?.alias || 'U'),
                      }}
                    >
                      {username?.slice(0, 2) || { username }}
                    </div>
                  )}
                </button>
                {userNavPanel ? <UserNavigationPanel /> : ''}
              </div>
            </div>
          </>
        ) : (
          <>
            <Link className="btn-dark py-2" to="/signin">
              Sign In
            </Link>
            <Link className="btn-light py-2 hidden md:block" to="/signup">
              Sign Up
            </Link>
          </>
        )}
      </nav>
      <AnimationWrapper>
        {showCreateModal && (
          <PostEditModal
            post={{}} // empty post = create mode
            onClose={() => setShowCreateModal(false)}
            onSave={handleCreateSave}
          />
        )}
      </AnimationWrapper>

      <Outlet />
    </>
  );
};

export default Navbar;
