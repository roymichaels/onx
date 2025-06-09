import { Link, useNavigate } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import { useContext } from 'react';
import { UserContext } from '../App';
import { useAdmin } from '../contexts/AdminContext';
import { logoutUser } from '../common/user';

const UserNavigationPanel = () => {
  const { userAuth = {}, setUserAuth } = useContext(UserContext);
  const { isAdmin, isSuperAdmin } = useAdmin();
  const navigate = useNavigate();

  const { username = '', profile_img = '' } = userAuth;

  const signOutUser = () => {
    logoutUser();
    setUserAuth({});
    navigate('/signin?t=' + Date.now(), { replace: true });
  };

  function stringToColor(str = '') {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue = Math.abs(hash) % 360;
    return `hsl(${hue}, 70%, 60%)`;
  }

  return (
    <AnimationWrapper
      className="absolute right-0 z-50"
      transition={{ duration: 0.2 }}
    >
      <div className="bg-white absolute right-0 border border-grey w-60 duration-200">
        {/* User Profile Header */}
        <div className="flex items-center gap-3 p-4 border-b border-grey">
          {profile_img ? (
            <img
              src={profile_img}
              alt="profile img"
              className="h-full object-cover rounded-full"
            />
          ) : (
            <div
              className="h-full rounded-full flex items-center justify-center p-2 text-white font-bold text-xl uppercase"
              style={{
                backgroundColor: stringToColor(username),
              }}
            >
              {username?.slice(0, 2) || 'U'}
            </div>
          )}
          <div>
            <p className="text-dark-grey text-xl font-bold">
              @{username || 'User'}
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        {(isAdmin || isSuperAdmin) && (
          <Link
            to="/admin"
            className="w-full text-left border-t border-grey px-8 py-4 hover:bg-grey transition-colors flex items-center gap-2"
          >
            <span className="font-bold ">Admin Dashboard</span>
          </Link>
        )}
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
