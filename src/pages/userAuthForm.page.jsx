import { useContext, useRef, useEffect } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { Toaster, toast } from 'react-hot-toast';
import { storeInSession } from '../common/session';
import { UserContext } from '../App';
import { user } from '../common/gun';
import AnimationWrapper from '../common/page-animation';
import InputBox from '../components/input.component';

const UserAuthForm = ({ type }) => {
  const formRef = useRef();
  const navigate = useNavigate();
  const { userAuth, setUserAuth } = useContext(UserContext);
  const access_token = userAuth?.access_token;

  const profile_imgs_collections_list = [
    'adventurer',
    'avataaars',
    'bottts',
    'micah',
  ];
  const profile_imgs_name_list = ['Alex', 'Jamie', 'Taylor', 'Jordan', 'Casey'];

  function generateProfileImageURL() {
    const collection =
      profile_imgs_collections_list[
        Math.floor(Math.random() * profile_imgs_collections_list.length)
      ];
    const seed =
      profile_imgs_name_list[
        Math.floor(Math.random() * profile_imgs_name_list.length)
      ];
    return `https://api.dicebear.com/6.x/${collection}/svg?seed=${seed}`;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = formRef?.current;
    if (!form) return toast.error('Form is not mounted properly.');

    const formData = new FormData(form);
    const username = formData.get('username');
    const password = formData.get('password');

    if (!username || username.length < 3)
      return toast.error('Username must be at least 3 characters');
    if (!password || password.length < 6)
      return toast.error('Password must be at least 6 characters');

    if (type === 'sign-up') {
      user.create(username, password, (ack) => {
        if (ack.err) {
          toast.error('That username is already taken. Reloading form...');
          setTimeout(() => window.location.reload(), 1000);
          return;
        }

        // Authenticate and store profile image + username
        user.auth(username, password, (authAck) => {
          if (authAck.err) return toast.error(authAck.err);

          const profile_img = generateProfileImageURL();

          // 🔥 SAVE THE USERNAME ON PROFILE NODE!
          user.get('profile').put({ username });
          user.get('alias').put(username); // also save on alias for Gun compatibility
          user.get('profile_img').put(profile_img);

          const profile = {
            username,
            access_token: user.is.pub,
            profile_img,
          };

          storeInSession('user', JSON.stringify(profile));
          setUserAuth(profile);

          toast.success('Signup successful! Redirecting to login...');
          setTimeout(() => navigate('/signin'), 1000);
        });
      });
    } else {
      user.auth(username, password, (ack) => {
        if (ack.err) return toast.error('Invalid username or password');

        // 🔥 ALWAYS FETCH HUMAN-READABLE USERNAME FROM PROFILE
        user.get('profile_img').once((profile_img) => {
          user
            .get('profile')
            .get('username')
            .once((profileUsername) => {
              const finalUsername = profileUsername || username;
              const profile = {
                username: finalUsername,
                access_token: user.is.pub,
                profile_img: profile_img || '',
              };
              storeInSession('user', JSON.stringify(profile));
              setUserAuth(profile);
              toast.success('Signed in successfully');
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
            {type === 'sign-in' ? 'Welcome back' : 'Join us today'}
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
              Don't have an account?
              <Link to="/signup" className="underline text-black text-xl ml-1">
                Join us today
              </Link>
            </p>
          ) : (
            <p className="mt-6 text-dark-grey text-xl text-center">
              Already a member?
              <Link to="/signin" className="underline text-black text-xl ml-1">
                Sign in here.
              </Link>
            </p>
          )}
        </form>
      </section>
    </AnimationWrapper>
  );
};

export default UserAuthForm;
