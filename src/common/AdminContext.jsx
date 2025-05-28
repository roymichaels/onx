import { createContext, useContext, useState, useEffect } from 'react';
import { user } from './gun';

export const AdminContext = createContext();

const AdminProvider = ({ children }) => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isStorePostlistUser, setIsStorePostlistUser] = useState(false);
  const [adminChecked, setAdminChecked] = useState(false); // ✅ new

  const ADMIN_USERNAMES = (import.meta.env.VITE_ADMIN_USERNAMES || 'admin')
    .split(',')
    .map((username) => username.trim()); // Parse admin usernames from .env
  const STORE_POSTLIST_USERNAME =
    import.meta.env.VITE_STORE_POSTLIST_USERNAME || 'storeuser'; // Store postlist username from .env

  useEffect(() => {
    user.get('alias').once((alias) => {
      const ADMIN_USERNAMES = (import.meta.env.VITE_ADMIN_USERNAMES || 'admin')
        .split(',')
        .map((username) => username.trim());

      const STORE_POSTLIST_USERNAME =
        import.meta.env.VITE_STORE_POSTLIST_USERNAME || 'storeuser';

      if (ADMIN_USERNAMES.includes(alias)) setIsAdmin(true);
      if (alias === STORE_POSTLIST_USERNAME) setIsStorePostlistUser(true);
      setAdminChecked(true); // ✅ now ready
    });
  }, []);

  return (
    <AdminContext.Provider
      value={{ isAdmin, isStorePostlistUser, adminChecked }}
    >
      {children}
    </AdminContext.Provider>
  );
};

export default AdminProvider;
export const useAdmin = () => useContext(AdminContext);
