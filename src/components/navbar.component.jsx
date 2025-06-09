import { useContext, useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import PostEditModal from './PostEditModal';
import { toast } from 'react-hot-toast';

import logo from '../imgs/logo.png';
import { UserContext } from '../App';
import { useAdmin } from '../contexts/AdminContext';
import UserNavigationPanel from './user-navigation.component';
import AnimationWrapper from '../common/page-animation';

const Navbar = () => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [userNavPanel, setUserNavPanel] = useState(false);

  const { userAuth = {} } = useContext(UserContext);
  const { isAdmin, isSuperAdmin } = useAdmin();
  const navigate = useNavigate();

  const { username, access_token, profile_img } = userAuth;

  function stringToColor(str = '') {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue = Math.abs(hash) % 360;
    return `hsl(${hue}, 70%, 60%)`;
  }

  const handleUserNavPanel = () => setUserNavPanel((prev) => !prev);
  const handleBlur = () => setTimeout(() => setUserNavPanel(false), 200);

  const handleCreateSave = (newpost) => {
    toast.success('post created successfully');
    setShowCreateModal(false);
    navigate(`/post/${newpost.post_id}`);
  };

  return (
    <>
      <nav className="navbar z-30">
        <Link to="/" className="flex-none w-32">
          <img src={logo} className="w-32 md:mx-6" alt="Logo" />
        </Link>

        {access_token ? (
          <>
            <div className="flex items-center gap-3 md:gap-6 ml-auto">
              {(isAdmin || isSuperAdmin) && (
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
                        backgroundColor: stringToColor(username || 'U'),
                      }}
                    >
                      {username?.slice(0, 2) || 'U'}
                    </div>
                  )}
                </button>
                {userNavPanel && <UserNavigationPanel />}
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
