<p align="right">
  EN | <a href="https://github.com/where-org/where-client/blob/main/README.ja.md">JA</a>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/where-org/where-client/main/.github/assets/where-client-logo.svg" alt="where-client" width="640">
</p>

<p align="center">
  <i>Client for where-server / where-socket</i>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@where-org/where-client"><img src="https://img.shields.io/npm/v/@where-org/where-client?labelColor=222&color=fff" alt="npm"></a>
  <a href="https://www.npmjs.com/package/@where-org/where-client"><img src="https://img.shields.io/npm/types/@where-org/where-client?labelColor=222&color=fff" alt="TypeScript"></a>
  <a href="https://www.npmjs.com/package/@where-org/where-client"><img src="https://img.shields.io/node/v/@where-org/where-client?labelColor=222&color=fff" alt="Node.js"></a>
  <a href="https://github.com/where-org/where-client/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@where-org/where-client?labelColor=222&color=fff" alt="License"></a>
</p>


where-client is the JavaScript (TypeScript) client for where-server and where-socket.
It runs in Node.js and in the browser.

## Installation
```
npm install @where-org/where-client
```

## Usage

### where-server
```js
import * as where from '@where-org/where-client';

const wc = await where.server.createClient({
  url: 'http://localhost:5570/where/v2/example',
  apiKey: 'whr_...', // or accessToken
});

// GET /where/v2/example/member/w/id>,10/l/offset,20:limit,20
const res = await wc.get('member', {
  where: { 'id>': 10 }, limit: { offset: 20, limit: 20 },
});

// a condition string works as well
await wc.get('member', 'w/id>,10/l/offset,20:limit,20');

await wc.post('member', { name: 'Yamada' });
await wc.put('member', { name: 'Takao' }, { where: { id: 1 } });
await wc.delete('member', { where: { id: 1 } });
```

Login with a user and password. The tokens are kept by the client.
```js
import * as where from '@where-org/where-client';

const wc = await where.server.createClient({
  url: 'http://localhost:5570/where/v2/example',
  autoRefresh: true, // refresh the access token on 401 and retry
});

const res = await wc.login('user', 'password');
```

Files are sent as `multipart/form-data`. Pass `Blob` or `File` objects (`FileList` in a browser).
```js
import * as where from '@where-org/where-client';
import { openAsBlob } from 'node:fs';

const wc = await where.server.createClient({
  url: 'http://localhost:5570/where/v2/example',
});

const res = await wc.post('photo', { title: 'cat' }, [await openAsBlob('./cat.jpg')]);
```

### where-socket
```js
import * as where from '@where-org/where-client';

// ws://{host}/{prefix}/{app}/{group}/{user}
const ws = await where.socket.createClient({
  url: 'ws://localhost:5580/where/example', group: 'room1', user: 'Yamada',
});

ws.on('message', (res) => console.log(res));

await ws.send({ message: 'hello' }, { where: { group: 'room1' } });

ws.close();
```

`createEmitter` is a more casual way to use where-socket. It exchanges events with the clients of the same group, like the EventEmitter of Node.js.
```js
import * as where from '@where-org/where-client';

const se = await where.socket.createEmitter({
  url: 'ws://localhost:5580/where/example', group: 'room1', user: 'Yamada',
});

se.on('chat', (user, message) => console.log(`${user}: ${message}`));
se.once('start', () => console.log('start'));

await se.emit('chat', 'Yamada', 'hello'); // to the other clients of room1

se.close();
```

| Function | Description |
|---|---|
| `on(event, cb)` | Calls `cb` every time the event arrives |
| `once(event, cb)` | Calls `cb` only once |
| `off(event, cb)` | Removes `cb` |
| `emit(event, ...args)` | Sends the event to the same group |
| `state()` | State of the connection (`readyState` of WebSocket) |
| `close()` | Disconnects |

- The server needs an app module that relays messages, such as [where-socket-app-general](https://github.com/where-org/where-socket-app-general).
- The sender does not receive its own events. Set `loopback` of where-socket-app-general to `true` to receive them.
- The arguments are sent as JSON.

### Either
`createClient` returns a where-server client for `http(s)://` and a where-socket client for `ws(s)://`.
```js
import * as where from '@where-org/where-client';

const wc = await where.createClient({
  url: 'http://localhost:5570/where/v2/example',
});
```

### Errors
```js
import * as where from '@where-org/where-client';

const wc = await where.server.createClient({
  url: 'http://localhost:5570/where/v2/example',
});

try {
  const res = await wc.get('member');
} catch (err) {
  if (err instanceof where.ServerException) {
    console.log(err.status.code.number); // 400, 401, 403, 404 ...
  }
}
```

- `where.ServerException`: where-server rejected the request (400, 401, 403, 404, 405 ...)
- `where.ServerError`: any other error response from where-server (500 ...)
- `where.ConnectionException`: where-server / where-socket could not be reached
- `where.ClientException`: the request was not sent because of invalid arguments (unknown condition key, no data ...)
