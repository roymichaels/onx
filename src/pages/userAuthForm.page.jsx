// src/pages/UserAuthForm.jsx
import { useState, useContext } from 'react';
import { createUser, loginUser } from '../common/user';
import { UserContext } from '../App';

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

      // Read the session you stored in localStorage inside loginUser()
      const sessionJson = localStorage.getItem('user');
      if (!sessionJson) {
        setError('Could not read session after login');
        return;
      }

      const session = JSON.parse(sessionJson);
      // session should look like { username, access_token }
      setUserAuth({
        username: session.username,
        access_token: session.access_token,
      });
    });
  };

  return (
    <div
      className="h-screen flex items-center justify-center p-4 pb-20"
      dir="rtl"
    >
      <div className="w-full max-w-xs bg-white p-6 rounded-lg shadow mb-20">
        <h1 className="text-2xl font-bold mb-4 text-center">
          {type === 'sign-in' ? 'התחברות' : 'הרשמה'}
        </h1>
        {error && <p className="text-red-500 text-sm mb-2">{error}</p>}
        <input
          type="text"
          placeholder="שם משתמש"
          value={alias}
          onChange={(e) => setAlias(e.target.value)}
          className="w-full mb-3 px-3 py-2 border rounded"
        />
        <input
          type="password"
          placeholder="סיסמה"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          className="w-full mb-4 px-3 py-2 border rounded"
        />
        <button
          onClick={handleAuth}
          className="w-full bg-black text-white py-2 rounded mb-2"
        >
          {type === 'sign-in' ? 'כניסה' : 'הרשמה'}
        </button>
      </div>
    </div>
  );
};

export default AuthForm;
