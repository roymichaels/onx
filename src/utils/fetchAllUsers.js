import { gun } from '../common/gun';

export const fetchAllUsers = () => {
  return new Promise((resolve) => {
    const usersList = [];
    const processedPubs = new Set();

    const processUser = async (pub) => {
      if (processedPubs.has(pub)) return;
      processedPubs.add(pub);

      const user = {
        pub,
        username: '—',
        createdAt: '—',
        createdAtRaw: Date.now(),
        role: 'user',
        profile_img: '',
        banned: false,
        isActive: false,
        lastActive: 'Never',
      };

      try {
        const [alias, role, profileImg, banned, createdAt, lastActive] =
          await Promise.all([
            new Promise((r) => gun.user(pub).get('alias').once(r)),
            new Promise((r) => gun.user(pub).get('role').once(r)),
            new Promise((r) => gun.user(pub).get('profile_img').once(r)),
            new Promise((r) => gun.user(pub).get('banned').once(r)),
            new Promise((r) => gun.user(pub).get('createdAt').once(r)),
            new Promise((r) => gun.user(pub).get('lastActive').once(r)),
          ]);

        if (alias) user.username = alias;
        if (role) user.role = role;
        if (profileImg) user.profile_img = profileImg;
        if (banned !== undefined) user.banned = banned;
        if (createdAt) {
          user.createdAt = new Date(createdAt).toLocaleDateString();
          user.createdAtRaw = createdAt;
        }
        if (lastActive) {
          user.lastActive = new Date(lastActive).toLocaleDateString();
          user.isActive = Date.now() - lastActive < 7 * 24 * 60 * 60 * 1000;
        }

        usersList.push(user);
        return user;
      } catch (err) {
        console.error('Error processing user:', pub, err);
      }
    };

    // Get users from multiple sources
    Promise.all([
      // From users index
      new Promise((resolve) => {
        gun
          .get('users')
          .map()
          .once((data, pub) => {
            if (pub) processUser(pub);
          });
        resolve();
      }),
      // From graph
      new Promise((resolve) => {
        const graph = gun.back(-1)._.graph;
        if (graph) {
          Object.keys(graph)
            .filter((key) => key.startsWith('~') && !key.includes('@'))
            .forEach((key) => processUser(key.slice(1)));
        }
        resolve();
      }),
    ]).then(() => {
      // Give time for async operations to complete
      setTimeout(() => {
        console.log('Found users:', usersList.length);
        resolve(usersList);
      }, 2000);
    });
  });
};
