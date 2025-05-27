import { createContext, useState, useEffect } from 'react';
import { user } from './gun';

export const AdminContext = createContext();

const AdminProvider = ({ children }) => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isStorePostlistUser, setIsStorePostlistUser] = useState(false);

  const ADMIN_USERNAMES = (import.meta.env.VITE_ADMIN_USERNAMES || 'admin')
    .split(',')
    .map((username) => username.trim()); // Parse admin usernames from .env
  const STORE_POSTLIST_USERNAME =
    import.meta.env.VITE_STORE_POSTLIST_USERNAME || 'storeuser'; // Store postlist username from .env

  useEffect(() => {
    user.get('alias').once((alias) => {
      console.log('Logged-in alias:', alias); // Debugging alias
      console.log('Admin Usernames:', ADMIN_USERNAMES); // Debugging admin usernames

      if (ADMIN_USERNAMES.includes(alias)) {
        setIsAdmin(true);
      } else {
        setIsAdmin(false);
      }

      if (alias === STORE_POSTLIST_USERNAME) {
        setIsStorePostlistUser(true);
      } else {
        setIsStorePostlistUser(false);
      }
    });
  }, [ADMIN_USERNAMES, STORE_POSTLIST_USERNAME]);

  return (
    <AdminContext.Provider value={{ isAdmin, isStorePostlistUser }}>
      {children}
    </AdminContext.Provider>
  );
};

export default AdminProvider;
