// src/contexts/AdminContext.jsx
import { createContext, useContext, useEffect, useState } from 'react';
import { user, gun } from '../common/gun';

export const AdminContext = createContext();

const AdminProvider = ({ children }) => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [adminUsername, setAdminUsername] = useState('');

  // Use correct ENV names
  const ADMIN_USERNAMES = (import.meta.env.VITE_ADMIN_USERNAMES || '')
    .split(',')
    .map((u) => u.trim().toLowerCase())
    .filter(Boolean);
  const SUPERADMIN_USERNAMES = (import.meta.env.VITE_SUPERADMIN_USERNAMES || '')
    .split(',')
    .map((u) => u.trim().toLowerCase())
    .filter(Boolean);

  // Core logic: only check after login
  useEffect(() => {
    const checkAdmin = async () => {
      const pub = user.is?.pub;
      if (!pub) {
        setIsAdmin(false);
        setIsSuperAdmin(false);
        setAdminUsername('');
        return;
      }
      user.get('alias').once((alias) => {
        if (!alias) {
          setIsAdmin(false);
          setIsSuperAdmin(false);
          setAdminUsername('');
          return;
        }
        setAdminUsername(alias);

        // Always check role on profile, fallback to env
        gun
          .get('user')
          .get(pub)
          .get('profile')
          .once((profile) => {
            let role = (profile && profile.role) || '';
            let aliasLc = alias.toLowerCase();
            let isAdminRole = role === 'admin' || role === 'superadmin';
            let isSuperAdminRole = role === 'superadmin';

            // Fallback: check if username is listed in ENV admin lists
            if (!isAdminRole) isAdminRole = ADMIN_USERNAMES.includes(aliasLc);
            if (!isSuperAdminRole)
              isSuperAdminRole = SUPERADMIN_USERNAMES.includes(aliasLc);

            setIsAdmin(isAdminRole);
            setIsSuperAdmin(isSuperAdminRole);
          });
      });
    };
    checkAdmin();
  }, [user.is?.pub]);

  return (
    <AdminContext.Provider value={{ isAdmin, isSuperAdmin, adminUsername }}>
      {children}
    </AdminContext.Provider>
  );
};

export default AdminProvider;
export const useAdmin = () => useContext(AdminContext);
