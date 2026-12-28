<p align="center">
  <img src="https://raw.githubusercontent.com/where-org/where-client/main/.github/assets/where-client-logo.svg" alt="where-client" width="520">
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@where-org/where-client"><img src="https://img.shields.io/npm/v/@where-org/where-client?labelColor=222&color=fff" alt="npm"></a>
  <a href="https://www.npmjs.com/package/@where-org/where-client"><img src="https://img.shields.io/npm/types/@where-org/where-client?labelColor=222&color=fff" alt="TypeScript"></a>
  <a href="https://www.npmjs.com/package/@where-org/where-client"><img src="https://img.shields.io/node/v/@where-org/where-client?labelColor=222&color=fff" alt="Node.js"></a>
  <a href="https://github.com/where-org/where-client/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@where-org/where-client?labelColor=222&color=fff" alt="License"></a>
</p>

<p align="center">
  EN | <a href="https://github.com/where-org/where-client/blob/main/README.ja.md">JA</a>
</p>

<hr>

<p align="center">
  <b>where-client</b> <i>Client for where-server / where-socket</i>
</p>

where-client is the JavaScript client for where-server (REST API) and where-socket (WebSocket).
It builds the where URL and condition query from plain objects, sends an API key or access token,
and turns error responses into exceptions. It runs in Node.js and in the browser.

## Installation
```
npm install @where-org/where-client
```

## Usage

### where-server
```js
import { server } from '@where-org/where-client';

const client = await server.createClient({
  url: 'http://localhost:5570/where/v2/example',
  apiKey: 'whr_...', // or accessToken
});

// GET /where/v2/example/member/w/id>,10/l/offset,20:limit,20
const rows = await client.get('member', {
  where: { 'id>': 10 }, limit: { offset: 20, limit: 20 },
});

// a condition string works as well
await client.get('member', 'w/id>,10/l/offset,20:limit,20');

await client.post('member', { name: 'Yamada' });
await client.put('member', { name: 'Suzuki' }, { where: { id: 1 } });
await client.delete('member', { where: { id: 1 } });
```

Login with a user and password. The tokens are kept by the client.
```js
const client = await server.createClient({
  url: 'http://localhost:5570/where/v2/example',
  autoRefresh: true, // refresh the access token on 401 and retry
});

await client.login('user', 'password');
```

Files are sent as `multipart/form-data`. Pass `Blob` or `File` objects (`FileList` in a browser).
```js
import { openAsBlob } from 'node:fs';

await client.post('photo', { title: 'cat' }, [await openAsBlob('./cat.jpg')]);
```

### where-socket
```js
import { socket } from '@where-org/where-client';

// ws://{host}/{prefix}/{app}/{group}/{user}
const client = await socket.createClient({
  url: 'ws://localhost:5580/where/general', group: 'room1', user: 'alice',
});

client.on('message', (data) => console.log(data));

await client.send({ message: 'hello' }, { where: { group: 'room1' } });

client.close();
```

Events between the clients of a group.
```js
const emitter = await socket.createEmitter({ url: 'ws://localhost:5580/where/general/room1/alice' });

emitter.on('greet', (name) => console.log(`hello, ${name}`));
await emitter.emit('greet', 'alice');
```

### Either
`createClient` returns a where-server client for `http(s)://` and a where-socket client for `ws(s)://`.
```js
import { createClient } from '@where-org/where-client';

const client = await createClient({ url: 'http://localhost:5570/where/v2/example' });
```

### Errors
```js
import { ServerException, ServerError, ConnectionException } from '@where-org/where-client';

try {
  await client.get('member');
} catch (err) {
  if (err instanceof ServerException) {
    console.log(err.status.code.number); // 400, 401, 403, 404 ...
  }
}
```

- `ServerException`: where-server rejected the request (400, 401, 403, 404, 405 ...)
- `ServerError`: any other error response from where-server (500 ...)
- `ConnectionException`: where-server / where-socket could not be reached
