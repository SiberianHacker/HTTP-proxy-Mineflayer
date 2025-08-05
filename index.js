process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const { createBot } = require('mineflayer');
const net = require('net');

const { BOT_NAME, MC_VER, MC_SERVER, MC_PORT, PROXY_HOST, PROXY_PORT, PROXY_USER, PROXY_PASS } = require('./settings.json')

const bot = createBot({
  host: MC_SERVER,
  username: BOT_NAME,
  version: MC_VER,
  port: MC_PORT,
  skipValidation: true,
  connect: (client) => {
    const socket = net.connect({
      host: PROXY_HOST,
      port: PROXY_PORT,
    });
	
    socket.on('connect', () => {
      console.log('Connected to proxy, sending CONNECT request..');
	  
      const req = 
        `CONNECT ${MC_SERVER}:${MC_PORT} HTTP/1.1\r\n` +
        `Host: ${MC_SERVER}:${MC_PORT}\r\n` +
        `Proxy-Authorization: Basic ${Buffer.from(`${PROXY_USER}:${PROXY_PASS}`).toString('base64')}\r\n` +
        `\r\n`;
      socket.write(req);
	  
      let data = '';
	  
      const onData = (chunk) => {
        data += chunk.toString();
        if (data.toLowerCase().includes('200 connection established')) {
          console.log('Proxy connected! Cleaning buffer...');
          socket.removeListener('data', onData);
          const payload = data.split('\r\n\r\n')[1] || '';
          if (payload) {
            console.error('There is extra data left in the buffer:', payload);
          }
          client.setSocket(socket);
          client.emit('connect');
        } else if (data.includes('\r\n\r\n')) {
          console.error('Proxy returned an error:', data.trim());
          socket.destroy();
        }
      };
      socket.on('data', onData);
    });

    socket.on('error', (err) => {
      console.error('Proxy error:', err);
    });
  }
});

bot.once('spawn', () => console.log('Spawned.'));
bot.on('message', async (message) => {
    console.log(message.toAnsi());
});
bot.on('error', (err) => console.error('Err: ', err));