import Gun from 'gun';
import 'gun/sea.js';

// Exactly your frontend peers:
const gun = Gun({
  peers: [
    'https://gun-manhattan.herokuapp.com/gun',
    'http://localhost:8765/gun', // ensure your local Gun relay is running, otherwise comment this line
  ],
});

const promoteAlias = 'roymichaels99'; // EXACT username
const newRole = 'superadmin';

let found = false;

console.log('🔍 Searching for user:', promoteAlias);

const timeout = setTimeout(() => {
  if (!found) {
    console.error('❌ User not found or Gun peer unreachable.');
    process.exit(1);
  }
}, 10000);

gun
  .get('user')
  .map()
  .once((userNode, pub) => {
    if (userNode?.profile?.username) {
      console.log('👀 Checking:', userNode.profile.username);
      if (userNode.profile.username === promoteAlias) {
        found = true;
        clearTimeout(timeout);
        console.log(`✅ Found ${promoteAlias}. Promoting now...`);
        gun
          .get('user')
          .get(pub)
          .get('profile')
          .get('role')
          .put(newRole, (ack) => {
            if (ack.err) {
              console.error('❌ Promotion failed:', ack.err);
            } else {
              console.log(
                `🎉 Successfully promoted ${promoteAlias} to ${newRole}!`
              );
            }
            process.exit(0);
          });
      }
    }
  });
