import { createContext, useContext, useState, useEffect } from 'react';
import { gun } from '../common/gun';
import { UserContext } from '../App';

export const AdminContext = createContext({
  role: 'user',
  isAdmin: false,
  isSuperAdmin: false,
});

const AdminProvider = ({ children }) => {
  const { userAuth } = useContext(UserContext);
  const pub = userAuth?.access_token; // use the same token in session

  const [role, setRole] = useState('user');
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    if (!pub) return; // no user, nothing to do
    const roleRef = gun.get('user').get(pub).get('profile').get('role');

    // reactively listen for changes
    roleRef.on((val) => {
      const current = val || 'user';
      setRole(current);
      setIsAdmin(current === 'admin' || current === 'superadmin');
      setIsSuperAdmin(current === 'superadmin');
    });

    // cleanup on unmount or pub change
    return () => {
      roleRef.off();
    };
  }, [pub]);

  return (
    <AdminContext.Provider value={{ role, isAdmin, isSuperAdmin }}>
      {children}
    </AdminContext.Provider>
  );
};

export default AdminProvider;
export const useAdmin = () => useContext(AdminContext);
