// promote.js
import Gun from 'gun';
import SEA from 'gun/sea.js';

// point to the same peers your app uses:
const gun = Gun({
  peers: [
    'https://gun-manhattan.herokuapp.com/gun',
    'http://localhost:8765/gun',
  ],
});

const alias = 'roymichaels99';
const password = '<<that user’s password>>';

gun.user().auth(alias, password, async (ack) => {
  if (ack.err) {
    console.error('❌ Authentication failed:', ack.err);
    process.exit(1);
  }
  console.log('🔑 Authenticated as', ack.pub);

  // now we are allowed to write into our own profile
  gun
    .user()
    .get('profile')
    .get('role')
    .put('superadmin', (ack) => {
      if (ack.err) {
        console.error('❌ Promotion failed:', ack.err);
      } else {
        console.log('🎉 Successfully promoted to superadmin!');
      }
      process.exit(0);
    });
});
