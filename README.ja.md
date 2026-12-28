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
  <a href="https://github.com/where-org/where-client/blob/main/README.md">EN</a> | JA
</p>

<hr>

<p align="center">
  <b>where-client</b> <i>Client for where-server / where-socket</i>
</p>

where-client は、where-server（REST API）と where-socket（WebSocket）の JavaScript クライアントです。
オブジェクトから where の URL と条件クエリを組み立て、API キーやアクセストークンを送り、
エラーの応答を例外にします。Node.js でもブラウザでも動きます。

## インストール
```
npm install @where-org/where-client
```

## 使い方

### where-server
```js
import { server } from '@where-org/where-client';

const client = await server.createClient({
  url: 'http://localhost:5570/where/v2/example',
  apiKey: 'whr_...', // accessToken でもよい
});

// GET /where/v2/example/member/w/id>,10/l/offset,20:limit,20
const rows = await client.get('member', {
  where: { 'id>': 10 }, limit: { offset: 20, limit: 20 },
});

// 条件は文字列でも渡せる
await client.get('member', 'w/id>,10/l/offset,20:limit,20');

await client.post('member', { name: 'Yamada' });
await client.put('member', { name: 'Suzuki' }, { where: { id: 1 } });
await client.delete('member', { where: { id: 1 } });
```

ユーザーとパスワードでログインします。トークンはクライアントが持ちます。
```js
const client = await server.createClient({
  url: 'http://localhost:5570/where/v2/example',
  autoRefresh: true, // 401 のときにアクセストークンを更新して送り直す
});

await client.login('user', 'password');
```

ファイルは `multipart/form-data` で送ります。`Blob` か `File`（ブラウザでは `FileList`）を渡します。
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

同じ group のクライアントの間でイベントを送り合います。
```js
const emitter = await socket.createEmitter({ url: 'ws://localhost:5580/where/general/room1/alice' });

emitter.on('greet', (name) => console.log(`hello, ${name}`));
await emitter.emit('greet', 'alice');
```

### どちらでも
`createClient` は、`http(s)://` なら where-server のクライアントを、`ws(s)://` なら where-socket のクライアントを返します。
```js
import { createClient } from '@where-org/where-client';

const client = await createClient({ url: 'http://localhost:5570/where/v2/example' });
```

### エラー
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

- `ServerException`: where-server がリクエストを断った（400、401、403、404、405 など）
- `ServerError`: where-server のそれ以外のエラーの応答（500 など）
- `ConnectionException`: where-server・where-socket に届かなかった
