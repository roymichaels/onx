import { Link, useNavigate } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import { useContext } from 'react';
import { UserContext } from '../App';
import { logoutUser } from '../common/session';
import { user } from '../common/gun';
import { useAdmin, AdminContext } from '../contexts/AdminContext';

const UserNavigationPanel = () => {
  const {
    userAuth: { username },
    setUserAuth,
  } = useContext(UserContext);
  const { isAdmin } = useAdmin();
  const navigate = useNavigate();

  const signOutUser = () => {
    logoutUser();
  };

  return (
    <AnimationWrapper
      className="absolute right-0 z-50"
      transition={{ duration: 0.2 }}
    >
      <div className="bg-white absolute right-0 border border-grey w-60 duration-200 ">
        {/* Add admin panel link only for admins */}
        {isAdmin && (
          <button
            onClick={() => navigate('/admin')}
            className="text-left p-4 hover:bg-grey w-full pl-8 py-4"
          >
            <h1 className="font-bold text-xl mb-1 text-black hover:text-blue-500">
              Admin Dashboard
            </h1>
          </button>
        )}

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
