# where-client
Client for where-server / where-socket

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
