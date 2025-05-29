import { useContext, useState, useEffect } from 'react';
import BlogEditModal from '../components/BlogEditModal';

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

  const ADMIN_USERNAMES = (import.meta.env.VITE_ADMIN_USERNAMES || 'admin')
    .split(',')
    .map((username) => username.trim()); // Parse admin usernames from .env
  const STORE_POSTLIST_USERNAME =
    import.meta.env.VITE_STORE_POSTLIST_USERNAME || 'storeuser'; // Store postlist username from .env

  const {
    userAuth: { access_token, profile_img } = {}, // fallback to empty object to avoid destructure errors
  } = useContext(UserContext);

  useEffect(() => {
    user.get('alias').once((alias) => {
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

  return (
    <>
      <nav className="navbar">
        <Link to="/" className="flex-none w-32">
          <img src={logo} className="w-32" alt="Logo" />
        </Link>

        {access_token ? (
          <>
            {/* {isAdmin && (
              <div
                className={
                  'absolute bg-white w-full left-0 top-full mt-0.5 border-b border-grey py-4 px-[5vw] md:border-0 md:block md:relative md:inset-0 md:p-0 md:w-auto md:show ' +
                  (searchBoxVisibility ? 'show' : 'hide')
                }
              >
                <input
                  type="text"
                  placeholder="Search"
                  className="w-full md:w-auto bg-grey p-4 pl-6 pr-[12%] md:pr-6 rounded-full placeholder:text-dark-grey md:pl-12"
                />
                <i className="fi fi-rr-search absolute right-[10%] md:pointer-events-none md:left-5 top-1/2 -translate-y-1/2 text-xl text-dark-grey"></i>
              </div>
            )} */}

            <div className="flex items-center gap-3 md:gap-6 ml-auto">
              {/* {isAdmin && (
                <button
                  className="md:hidden bg-grey w-12 h-12 rounded-full items-center flex justify-center"
                  onClick={() =>
                    setSearchBoxVisibility((currentVal) => !currentVal)
                  }
                >
                  <i className="fi fi-rr-search text-xl"></i>
                </button>
              )} */}

              {isAdmin && (
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="items-center flex justify-center"
                  title="Create Post"
                >
                  <i className="fi fi-rr-file-edit text-2xl"></i>
                </button>
              )}

              {/* {isAdmin && (
                <Link to="/dashboard/notification">
                  <button className="w-12 h-12 rounded-full bg-grey relative hover:bg-white/10 ">
                    <i className="fi fi-rr-bell text-2xl block mt-1"></i>
                  </button>
                </Link>
              )} */}

              {/* 
              {isStorePostlistUser && (
                <Link to="/store/posts">
                  <button className="w-12 h-12 rounded-full bg-grey relative hover:bg-white/10">
                    <i className="fi fi-rr-list text-2xl block mt-1"></i>
                  </button>
                </Link>
              )} */}

              <div
                className="relative"
                onClick={handleUserNavPanel}
                onBlur={handleBlur}
              >
                <button className="w-12 h-12 mt-1">
                  <img
                    src={profile_img}
                    alt="profile img"
                    className="w-full h-full object-cover rounded-full"
                  />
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
          <BlogEditModal
            blog={{}} // empty blog = create mode
            onClose={() => setShowCreateModal(false)}
            onSave={(newPost) => {
              setShowCreateModal(false);
              // Optional: redirect or refresh feed if needed
              // navigate(`/blog/${newPost.blog_id}`);
            }}
          />
        )}
      </AnimationWrapper>

      <Outlet />
    </>
  );
};

export default Navbar;
