<p align="right">
  <a href="https://github.com/where-org/where-client/blob/main/README.md">EN</a> | JA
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


where-client は、where-serverとwhere-socketのJavaScript（TypeScript）クライアントです。
Node.js、ブラウザで動作します。

## インストール
```
npm install @where-org/where-client
```

## 使い方

### where-server
```js
import * as where from '@where-org/where-client';

const wc = await where.server.createClient({
  url: 'http://localhost:5570/where/v2/example',
  apiKey: 'whr_...', // accessToken でもよい
});

// GET /where/v2/example/member/w/id>,10/l/offset,20:limit,20
const res = await wc.get('member', {
  where: { 'id>': 10 }, limit: { offset: 20, limit: 20 },
});

// 条件は文字列でも渡せる
await wc.get('member', 'w/id>,10/l/offset,20:limit,20');

await wc.post('member', { name: 'Yamada' });
await wc.put('member', { name: 'Takao' }, { where: { id: 1 } });
await wc.delete('member', { where: { id: 1 } });
```

ユーザーとパスワードでログインします。トークンはクライアントが持ちます。
```js
import * as where from '@where-org/where-client';

const wc = await where.server.createClient({
  url: 'http://localhost:5570/where/v2/example',
  autoRefresh: true, // 401 のときにアクセストークンを更新して送り直す
});

const res = await wc.login('user', 'password');
```

ファイルは `multipart/form-data` で送ります。`Blob` か `File`（ブラウザでは `FileList`）を渡します。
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

`createEmitter` は、where-socket をもっと気軽に使うための関数です。同じ group のクライアントと、Node.js の EventEmitter のようにイベントを送り合います。
```js
import * as where from '@where-org/where-client';

const se = await where.socket.createEmitter({
  url: 'ws://localhost:5580/where/example', group: 'room1', user: 'Yamada',
});

se.on('chat', (user, message) => console.log(`${user}: ${message}`));
se.once('start', () => console.log('start'));

await se.emit('chat', 'Yamada', 'hello'); // room1 のほかのクライアントに届く

se.close();
```

| 関数 | 説明 |
|---|---|
| `on(event, cb)` | イベントが届くたびに `cb` を呼ぶ |
| `once(event, cb)` | 1 回だけ `cb` を呼ぶ |
| `off(event, cb)` | 足した `cb` を外す |
| `emit(event, ...args)` | 同じ group にイベントを送る |
| `state()` | 接続の状態（WebSocket の `readyState`） |
| `close()` | 切断する |

- サーバーには、[where-socket-app-general](https://github.com/where-org/where-socket-app-general) のような、メッセージを中継する app モジュールが必要です。
- 送った本人には届きません。where-socket-app-general の `loopback` を `true` にすると届きます。
- 引数は JSON で送られます。

### どちらでも
`createClient` は、`http(s)://` なら where-server のクライアントを、`ws(s)://` なら where-socket のクライアントを返します。
```js
import * as where from '@where-org/where-client';

const wc = await where.createClient({
  url: 'http://localhost:5570/where/v2/example',
});
```

### エラー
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

- `where.ServerException`: where-server がリクエストを断った（400、401、403、404、405 など）
- `where.ServerError`: where-server のそれ以外のエラーの応答（500 など）
- `where.ConnectionException`: where-server・where-socket に届かなかった
- `where.ClientException`: 引数の間違いで、リクエストを送らなかった（条件の知らないキー、データなし など）
