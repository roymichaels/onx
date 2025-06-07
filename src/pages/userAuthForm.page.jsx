import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createUser, loginUser } from '../common/user';

const AuthForm = () => {
  const [alias, setAlias] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [mode, setMode] = useState('login'); // 'login' or 'signup'
  const navigate = useNavigate();

  const handleAuth = () => {
    const action = mode === 'login' ? loginUser : createUser;

    action(alias.trim(), pass, (err) => {
      if (err) return setError(err);
      navigate('/');
    });
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-white flex flex-col justify-center items-center px-4"
    >
      <div className="w-full max-w-xs text-center">
        <h1 className="text-3xl font-bold mb-4 text-black">ברוכים הבאים</h1>
        <p className="text-sm text-gray-600 mb-6">
          {mode === 'login' ? 'התחבר לחשבון שלך' : 'צור חשבון חדש'}
        </p>

        <input
          type="text"
          placeholder="שם משתמש"
          value={alias}
          onChange={(e) => setAlias(e.target.value)}
          className="w-full px-4 py-3 mb-4 border rounded-md text-right"
        />

        <input
          type="password"
          placeholder="סיסמה"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          className="w-full px-4 py-3 mb-4 border rounded-md text-right"
        />

        {error && <p className="text-red-500 text-sm mb-3">{error}</p>}

        <button
          onClick={handleAuth}
          className="w-full bg-black text-white py-3 rounded-md mb-2"
        >
          {mode === 'login' ? 'כניסה' : 'הרשמה'}
        </button>

        <p
          className="text-sm text-gray-500 mt-2 underline cursor-pointer"
          onClick={() => {
            setError('');
            setMode(mode === 'login' ? 'signup' : 'login');
          }}
        >
          {mode === 'login'
            ? 'אין לך חשבון? לחץ להרשמה'
            : 'כבר יש לך חשבון? לחץ לכניסה'}
        </p>
      </div>
    </div>
  );
};

export default AuthForm;
