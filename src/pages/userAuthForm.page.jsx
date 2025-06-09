// src/pages/UserAuthForm.jsx
import { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { createUser, loginUser } from '../common/user';
import { UserContext } from '../App';
import { toast } from 'react-hot-toast';

const AuthForm = ({ type }) => {
  const { setUserAuth } = useContext(UserContext);
  const [alias, setAlias] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');

  const handleAuth = () => {
    setError('');
    const action = type === 'sign-in' ? loginUser : createUser;

    action(alias.trim(), pass, (err, userInstance) => {
      if (err) {
        setError(err.toString());
        return;
      }

      // Read the session you stored in localStorage inside loginUser()/createUser()
      const sessionJson = localStorage.getItem('user');
      if (!sessionJson) {
        setError('לא ניתן לקרוא את המידע לאחר ההתחברות');
        return;
      }
      const session = JSON.parse(sessionJson);
      setUserAuth({
        username: session.username,
        access_token: session.access_token,
      });
      toast.success(type === 'sign-in' ? 'התחברת בהצלחה!' : 'נרשמת בהצלחה!');
    });
  };

  return (
    <div
      className="h-screen flex items-center justify-center px-4 bg-gray-50"
      dir="rtl"
    >
      <div className="w-full max-w-md bg-white p-8 rounded-lg shadow-lg">
        <h1 className="text-3xl font-bold mb-6 text-center">
          {type === 'sign-in' ? 'התחברות' : 'הרשמה'}
        </h1>

        {error && (
          <p className="text-red-600 text-sm mb-4 text-center">{error}</p>
        )}

        <label className="block mb-2 font-medium">שם משתמש</label>
        <input
          type="text"
          placeholder="הכנס שם משתמש"
          value={alias}
          onChange={(e) => setAlias(e.target.value)}
          className="w-full mb-4 px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-400"
        />

        <label className="block mb-2 font-medium">סיסמה</label>
        <input
          type="password"
          placeholder="הכנס סיסמה"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          className="w-full mb-6 px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-400"
        />

        <button
          onClick={handleAuth}
          className="w-full bg-black text-white py-3 rounded-lg text-lg font-semibold hover:bg-gray-800 transition"
        >
          {type === 'sign-in' ? 'כניסה' : 'הרשמה'}
        </button>

        <div className="mt-6 text-center">
          {type === 'sign-in' ? (
            <>
              <span className="text-gray-600">אין לך חשבון?</span>{' '}
              <Link
                to="/signup"
                className="text-blue-600 font-bold hover:underline"
              >
                הירשם עכשיו
              </Link>
            </>
          ) : (
            <>
              <span className="text-gray-600">כבר יש לך חשבון?</span>{' '}
              <Link
                to="/signin"
                className="text-blue-600 font-bold hover:underline"
              >
                התחבר כאן
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthForm;
