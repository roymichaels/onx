// src/utils/fetchAllUsers.js
import { gun } from '../common/gun';

export async function fetchAllUsers() {
  const pubs = new Set();

  // 1) Gather all pubs from your “users” index
  await new Promise((resolve) => {
    gun
      .get('users')
      .map()
      .once((_, pub) => {
        if (pub && !pub.startsWith('_')) pubs.add(pub);
      });
    setTimeout(resolve, 1000);
  });

  // 2) Fetch each profile
  const users = await Promise.all(
    [...pubs].map(async (pub) => {
      const profile = await new Promise((res) =>
        gun.get('user').get(pub).get('profile').once(res)
      );
      return {
        pub,
        username: profile?.username || pub.slice(0, 6),
        role: profile?.role || 'user',
        createdAtRaw: Date.parse(profile?.createdAt) || 0,
        createdAt: profile?.createdAt
          ? new Date(profile.createdAt).toLocaleDateString()
          : '—',
        profile_img: profile?.avatar || '',
        banned: !!profile?.banned,
        lastActiveRaw: profile?.lastActive || 0,
        lastActive: profile?.lastActive
          ? new Date(profile.lastActive).toLocaleDateString()
          : 'Never',
        isActive:
          profile?.lastActive &&
          Date.now() - profile.lastActive < 7 * 24 * 60 * 60 * 1000,
      };
    })
  );

  // Sort newest first
  users.sort((a, b) => b.createdAtRaw - a.createdAtRaw);
  return users;
}
