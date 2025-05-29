import { createContext, useContext, useState, useEffect } from 'react';
import { user } from './gun';

export const AdminContext = createContext();

const AdminProvider = ({ children }) => {
  const [isAdmin, setIsAdmin] = useState(false); // State for admin user
  const [isStorePostlistUser, setIsStorePostlistUser] = useState(false); // State for store postlist user
  const [adminChecked, setAdminChecked] = useState(false); // State to track if admin check is complete

  const ADMIN_USERNAMES = (import.meta.env.VITE_ADMIN_USERNAMES || 'admin')
    .split(',')
    .map((username) => username.trim()); // Parse admin usernames from .env
  const STORE_POSTLIST_USERNAME = (
    import.meta.env.VITE_STORE_POSTLIST_USERNAME || 'storeuser'
  ).trim(); // Store postlist username from .env
  const isStrictMatch = (input, target) => input === target;

  const checkIsAdminUser = (alias) =>
    ADMIN_USERNAMES.some((admin) => isStrictMatch(alias, admin)); // Renamed to avoid redeclaration

  const checkIsStorePostlistUser = (alias) =>
    isStrictMatch(alias, STORE_POSTLIST_USERNAME); // Renamed to avoid redeclaration
  useEffect(() => {
    user.get('alias').once((alias) => {
      const ADMIN_USERNAMES = (import.meta.env.VITE_ADMIN_USERNAMES || 'admin')
        .split(',')
        .map((username) => username.trim());

      const STORE_POSTLIST_USERNAME =
        import.meta.env.VITE_STORE_POSTLIST_USERNAME || 'storeuser';

      if (ADMIN_USERNAMES.includes(alias)) setIsAdmin(true);
      if (alias === STORE_POSTLIST_USERNAME) setIsStorePostlistUser(true);
      if (ADMIN_USERNAMES.includes(alias)) setIsAdmin(true);
      if (alias === STORE_POSTLIST_USERNAME) setIsStorePostlistUser(true);
      setAdminChecked(true); // Mark admin check as complete
    });
  }, []); // Ensure effect runs once on mount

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
