// ✅ FIXED USER AUTH FORM (Login / Signup)
// Includes:
// - Alias existence check
// - Re-authentication validation
// - Enforced pub-key mapping
// - Gun session fixes

import { useContext, useRef, useEffect } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { Toaster, toast } from 'react-hot-toast';
import { storeInSession, lookInSessions } from '../common/session';
import { UserContext } from '../App';
import { gun, user } from '../common/gun';
import AnimationWrapper from '../common/page-animation';
import InputBox from '../components/input.component';

const profile_imgs_collections_list = [
  'adventurer',
  'avataaars',
  'bottts',
  'micah',
];
const profile_imgs_name_list = ['Alex', 'Jamie', 'Taylor', 'Jordan', 'Casey'];

const generateProfileImageURL = () => {
  const collection =
    profile_imgs_collections_list[
      Math.floor(Math.random() * profile_imgs_collections_list.length)
    ];
  const seed =
    profile_imgs_name_list[
      Math.floor(Math.random() * profile_imgs_name_list.length)
    ];
  return `https://api.dicebear.com/6.x/${collection}/svg?seed=${seed}`;
};

const UserAuthForm = ({ type }) => {
  const formRef = useRef();
  const navigate = useNavigate();
  const { userAuth, setUserAuth } = useContext(UserContext);
  const access_token = userAuth?.access_token;

  useEffect(() => {
    sessionStorage.clear();
    localStorage.clear();
    indexedDB.deleteDatabase('radata');
  }, []);

  const checkAliasExists = async (alias) => {
    return new Promise((resolve) => {
      gun.get(`~@${alias}`).once((data) => {
        resolve(!!data);
      });
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = formRef?.current;
    if (!form) return toast.error('Form not ready.');

    const formData = new FormData(form);
    const rawUsername = formData.get('username');
    const password = formData.get('password');

    if (!rawUsername || rawUsername.length < 3)
      return toast.error('Username too short');
    if (!password || password.length < 6)
      return toast.error('Password too short');

    const username = rawUsername.toLowerCase();

    if (type === 'sign-up') {
      const aliasExists = await checkAliasExists(username);
      if (aliasExists) return toast.error('Username already taken');

      user.create(username, password, (ack) => {
        if (ack.err) return toast.error('Signup error: ' + ack.err);

        user.auth(username, password, (authAck) => {
          if (authAck.err) return toast.error('Auth failed after signup');

          const profile_img = generateProfileImageURL();
          const pub = user.is.pub;

          gun.get(`~@${username}`).put(pub); // 🔒 Manual alias → pub mapping

          user.get('alias').put(username);
          user.get('profile_img').put(profile_img);

          const profile = {
            username,
            access_token: pub,
            profile_img,
          };

          storeInSession('user', profile);
          setUserAuth(profile);

          toast.success('Signup complete');
          navigate('/');
        });
      });
    } else {
      // --- SIGN IN ---
      gun.get(`~@${username}`).once((pubKey) => {
        if (!pubKey) return toast.error('No user found with that username');

        user.auth(username, password, (ack) => {
          if (ack.err) return toast.error('Invalid credentials');

          const pub = user.is.pub;
          user.get('profile_img').once((profile_img) => {
            const profile = {
              username,
              access_token: pub,
              profile_img: profile_img || '',
            };

            storeInSession('user', profile);
            setUserAuth(profile);

            toast.success('Logged in');
            navigate('/');
          });
        });
      });
    }
  };

  return access_token ? (
    <Navigate to="/" />
  ) : (
    <AnimationWrapper keyValue={type}>
      <section className="h-cover flex items-center justify-center">
        <Toaster />
        <form
          ref={formRef}
          className="w-[80%] max-w-[400px]"
          onSubmit={handleSubmit}
        >
          <h1 className="text-4xl font-gelasio capitalize text-center mb-24">
            {type === 'sign-in' ? 'ברוך הבא' : 'הצטרף אלינו היום'}
          </h1>

          <InputBox
            name="username"
            type="text"
            placeholder="Username"
            icon="fi-rr-user"
            autoComplete="username"
          />
          <InputBox
            name="password"
            type="password"
            placeholder="Password"
            icon="fi-rr-key"
            autoComplete="current-password"
          />

          <button className="btn-dark center mt-14" type="submit">
            {type.replace('-', ' ')}
          </button>

          {type === 'sign-in' ? (
            <p className="mt-6 text-dark-grey text-xl text-center">
              אין לך משתמש?
              <Link
                to="/signup"
                className="mr-2 underline text-black text-xl ml-1"
              >
                הצטרף אלינו היום
              </Link>
            </p>
          ) : (
            <p className="mt-6 text-dark-grey text-xl text-center">
              כבר נרשמת?
              <Link
                to="/signin"
                className="underline mr-2 text-black text-xl ml-1"
              >
                לחץ להתחברות
              </Link>
            </p>
          )}
        </form>
      </section>
    </AnimationWrapper>
  );
};

export default UserAuthForm;
