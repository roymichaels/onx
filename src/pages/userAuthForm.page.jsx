import { useContext, useRef } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { Toaster, toast } from 'react-hot-toast';
import { storeInSession } from '../common/session';
import { UserContext } from '../App';
import { gun, user, SEA } from '../common/gun';
import AnimationWrapper from '../common/page-animation';
import InputBox from '../components/input.component';

const generateProfileImageURL = () => {
  const collections = ['adventurer', 'avataaars', 'bottts', 'micah'];
  const names = ['Alex', 'Jamie', 'Taylor', 'Jordan', 'Casey'];
  const collection =
    collections[Math.floor(Math.random() * collections.length)];
  const seed = names[Math.floor(Math.random() * names.length)];
  return `https://api.dicebear.com/6.x/${collection}/svg?seed=${seed}`;
};

const UserAuthForm = ({ type }) => {
  const formRef = useRef();
  const navigate = useNavigate();
  const { userAuth, setUserAuth } = useContext(UserContext);

  const checkAliasExists = async (alias) => {
    return new Promise((resolve) => {
      gun
        .get('~@' + alias)
        .get(alias)
        .once((data) => {
          const exists = typeof data === 'string' && data.startsWith('~');
          resolve(exists);
        });
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = formRef.current;
    if (!form) return toast.error('Form error');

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

        user.auth(username, password, async (authAck) => {
          if (authAck.err) return toast.error('Auth failed after signup');

          const pub = user.is?.pub;
          if (!pub) return toast.error('Signup failed: pub missing');

          const profile_img = generateProfileImageURL();

          gun
            .get('~@' + username)
            .get(username)
            .put('~' + pub);
          user.get('alias').put(username);
          user.get('profile_img').put(profile_img);
          user.get('profile').put({
            username,
            profile_img,
            createdAt: new Date().toISOString(),
          });

          const profile = { username, access_token: pub, profile_img };
          storeInSession('user', profile);
          setUserAuth(profile);
          toast.success('Signup complete');
          navigate('/');
        });
      });
    } else {
      // Sign-in logic
      gun
        .get('~@' + username)
        .get(username)
        .once((pub) => {
          if (!pub || !pub.startsWith('~')) {
            return toast.error('User not found');
          }

          user.auth(username, password, (ack) => {
            if (ack.err) {
              console.error('Auth failed:', ack.err);
              return toast.error('Invalid credentials');
            }

            const loggedInPub = user.is?.pub;
            if (loggedInPub !== pub.slice(1)) {
              return toast.error('Mismatch in public key');
            }

            user.get('profile_img').once((profile_img) => {
              const profile = {
                username,
                access_token: loggedInPub,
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

  return userAuth?.access_token ? (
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

          <p className="mt-6 text-dark-grey text-xl text-center">
            {type === 'sign-in' ? (
              <>
                אין לך משתמש?
                <Link
                  to="/signup"
                  className="mr-2 underline text-black text-xl ml-1"
                >
                  הצטרף אלינו היום
                </Link>
              </>
            ) : (
              <>
                כבר נרשמת?
                <Link
                  to="/signin"
                  className="underline mr-2 text-black text-xl ml-1"
                >
                  לחץ להתחברות
                </Link>
              </>
            )}
          </p>
        </form>
      </section>
    </AnimationWrapper>
  );
};

export default UserAuthForm;
