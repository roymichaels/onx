import { Link, useNavigate } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import { useContext } from 'react';
import { UserContext } from '../App';
import { logoutUser } from '../common/session';
import { user } from '../common/gun';
import { useAdmin } from '../contexts/AdminContext';

const UserNavigationPanel = () => {
  const {
    userAuth: { username, profile_img },
    setUserAuth,
  } = useContext(UserContext);
  const { isAdmin } = useAdmin();
  const navigate = useNavigate();

  const signOutUser = async () => {
    try {
      // Clear Gun.js session
      await user.leave();

      // Clear React context
      setUserAuth({});

      // Clear all session data
      await logoutUser();

      // Clear IndexedDB
      await new Promise((resolve) => {
        const deleteRequest = indexedDB.deleteDatabase('radata');
        deleteRequest.onsuccess = () => {
          console.log('Gun.js database cleared');
          resolve();
        };
        deleteRequest.onerror = () => {
          console.error('Failed to clear Gun.js database');
          resolve();
        };
      });

      // Force hard refresh and redirect
      window.location.replace('/signin?t=' + new Date().getTime());
      window.location.reload(true);
    } catch (error) {
      console.error('Sign out error:', error);
      // Nuclear option: clear everything and reload
      sessionStorage.clear();
      localStorage.clear();
      window.location.replace('/signin');
      window.location.reload(true);
    }
  };

  return (
    <AnimationWrapper
      className="absolute right-0 z-50"
      transition={{ duration: 0.2 }}
    >
      <div className="bg-white absolute right-0 border border-grey w-60 duration-200">
        {/* User Profile Header */}
        <div className="flex items-center gap-3 p-4 border-b border-grey">
          <img
            src={profile_img || '/default-profile.png'} // Add a default profile image
            alt={username}
            className="w-10 h-10 rounded-full object-cover"
          />
          <div>
            <h2 className="font-medium text-black">{username}</h2>
            <p className="text-dark-grey text-sm">@{username}</p>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="flex flex-col">
          {/* <Link
            to="/editor"
            className="flex gap-2 items-center px-8 py-4 hover:bg-grey transition-colors"
          >
            <i className="fi fi-rr-file-edit"></i>
            <span>Write</span>
          </Link>

          <Link
            to={`/user/${username}`}
            className="flex gap-2 items-center px-8 py-4 hover:bg-grey transition-colors"
          >
            <i className="fi fi-rr-user"></i>
            <span>Profile</span>
          </Link> */}

          {isAdmin && (
            <Link
              to="/admin"
              className="flex gap-2 items-center px-8 py-4 hover:bg-grey transition-colors"
            >
              <i className="fi fi-rr-settings"></i>
              <span>Admin Dashboard</span>
            </Link>
          )}
        </div>

        {/* Sign Out Button */}
        <button
          onClick={signOutUser}
          className="w-full text-left border-t border-grey px-8 py-4 hover:bg-grey transition-colors text-red-500 flex items-center gap-2"
        >
          <i className="fi fi-rr-sign-out"></i>
          <span>Sign Out</span>
        </button>
      </div>
    </AnimationWrapper>
  );
};

export default UserNavigationPanel;
