import relay from '@gun-vue/relay';

relay.init({
  host: 'localhost',
  port: 8765,
  store: true, // Enables persistent storage
  path: 'public', // Serves static files from the 'public' directory
});
