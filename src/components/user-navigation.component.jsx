import { Link, useNavigate } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import { useContext } from 'react';
import { UserContext } from '../App';
import { user } from '../common/gun';
import { useAdmin } from '../contexts/AdminContext';
import { logoutUser } from '../common/user'; // ✅ CORRECT

const UserNavigationPanel = () => {
  const {
    userAuth: { username, profile_img },
    setUserAuth,
  } = useContext(UserContext);
  const { isAdmin } = useAdmin();
  const navigate = useNavigate();

  const signOutUser = () => {
    logoutUser();
    setUserAuth({});
    navigate('/signin?t=' + Date.now(), { replace: true });
  };
  function stringToColor(str) {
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
              className=" h-full object-cover rounded-full"
            />
          ) : (
            <div
              className=" h-full rounded-full flex items-center justify-center  p-2  text-white font-bold text-xl uppercase"
              style={{
                backgroundColor: stringToColor(username),
              }}
            >
              {username?.slice(0, 2) || { username }}
            </div>
          )}
          <div>
            <p className="text-dark-grey text-xl font-bold">@{username}</p>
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
