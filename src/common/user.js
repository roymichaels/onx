import GUN from 'gun';
import 'gun/sea';
import 'gun/axe';
import { useState } from 'react';

// Database
export const db = GUN();

// Gun User
export const user = db.user().recall({ sessionStorage: true });

user.get('alias');

export const username = useState('');

user.get('alias.').on((v) => username.set(v));

db.on('auth', async (event) => {
  const alias = await user.get('alias');
  username.set(alias);

  console.log(`signed in as ${alias}`);
});
