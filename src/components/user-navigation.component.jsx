import { Link, useNavigate } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import { useContext } from 'react';
import { UserContext } from '../App';
import { removeFromSession, logOutUser } from '../common/session';
import { user } from '../common/gun';

const UserNavigationPanel = () => {
  const {
    userAuth: { username },
    setUserAuth,
  } = useContext(UserContext);
  const navigate = useNavigate();

  const signOutUser = () => {
    try {
      user.leave(); // Logs out the user from Gun.js
      setUserAuth({}); // Clears the user authentication state
      removeFromSession('user'); // Removes user data from session storage
      navigate('/'); // Redirects to the home page
    } catch (error) {
      console.error('Error during sign out:', error);
      logOutUser(); // Fallback logout logic
      setUserAuth({});
      window.location.href = '/'; // Hard reload as a fallback
    }
  };

  return (
    <AnimationWrapper
      className="absolute right-0 z-50 "
      transition={{ duration: 0.2 }}
    >
      <div className="bg-white absolute right-0 border border-grey w-60 duration-200 ">
        {/* <Link to="/editor" className="flex gap-2 link md:hidden pl-8 py-4">
          <i className="fi fi-rr-file-edit"></i>
          <p>Write</p>
        </Link>
        <Link to={`/user/${username}`} className=" link pl-8 py-4">
          Profile
        </Link>
        <Link to={`/dashboard/blogs`} className=" link pl-8 py-4">
          Dashboard
        </Link>
        <Link to={`/settings/edit-profile`} className=" link pl-8 py-4">
          Settings
        </Link> */}
        <span className="absolute border-t border-grey  w-[100%]"></span>

        <button
          onClick={signOutUser}
          className="text-left p-4 hover:bg-grey w-full pl-8 py-4"
        >
          <h1 className="font-bold text-xl mb-1 text-black hover:text-red">
            Sign Out
          </h1>
          <p className="text-dark-grey">@{username}</p>
        </button>
      </div>
    </AnimationWrapper>
  );
};

export default UserNavigationPanel;
