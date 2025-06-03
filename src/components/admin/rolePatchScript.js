import { gun } from '../../common/gun';

export const patchUserRoles = () => {
  const seen = new Set();

  gun
    .get('user')
    .map()
    .on((userData, pubKey) => {
      if (!userData || seen.has(pubKey)) return;
      seen.add(pubKey);

      const userRef = gun.get('user').get(pubKey);

      userRef.get('role').on((role) => {
        if (!role || typeof role !== 'string') {
          userRef.get('role').put('user');
          console.log(`✅ Set role for ${userData.alias || pubKey}`);
        }
      });
    });
};
