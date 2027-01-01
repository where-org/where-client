import { WebSocket } from './websocket.js';

import { common, cq, da } from '@where-org/where-common';
import * as where from './pack.js';

/* createClient */
const createClient = async (config) => {

  const { subProtocol = 'echo-protocol', origin = undefined, reconnect = false, ...c } = config,
        { url, ...attribute } = common.util.url.socket.either(c);

  // url validation
  if (!url.match(/^ws[s]?:\/\//) || ['app', 'group', 'user'].some(k => !attribute[k])) {
    throw new where.UrlException(`"${url}" invalid URL`);
  }

  const on = {},
        sec = 5,
        state = { closed: false, timer: null };

  // later
  const later = (f) => {
    state.timer = setTimeout(f, sec * 1000);
  };

  // connect
  const connect = () => {

    return new Promise((resolve, reject) => {

      const connection = new WebSocket(url, subProtocol, origin);

      connection.onerror = (event) => {

        const err = 'Connection refused';

        if (!reconnect) {
          return reject(new where.ConnectionException(err));
        }

        if (state.closed) {
          return;
        }

        ;;; where.log({ error: err, mesasge: 'Reconnect after 5 seconds.' });

        later(() => {
          resolve(connect());
        });

      }

      connection.onopen = (event) => {
        resolve(connection);
      }

    });

  };

  return new Promise(async (resolve, reject) => {

    // reopen
    const reopen = () => {

      if (!reconnect || state.closed) {
        return;
      }

      ;;; where.log('The connection to the server is disconnected and will reconnect in 5 seconds.');

      later(async () => {

        const connection = await connect();

        if (state.closed) {
          return connection.close();
        }

        client.connection = connection;

        Object.entries(on).map(([k, v]) => {
          client.on(k, v);
        });

      });

    };

    // wrapper
    const wrapper = {

      message: async (event, cb) => {
        const { data } = event;
        cb(await new Promise(resolve => resolve(JSON.parse(data))).catch(err => data));
      },

      // on('close') de kansu wo tashitemo, saisetsuzoku suru
      close: (event, cb) => {
        reopen();
        cb(event);
      },

    };

    const client = {

      attribute,

      connection: await connect().catch(err => reject(err)),

      state: () => client.connection.readyState,

      on: (name, cb) => {

        on[name] = cb;

        if (client.connection) {
          client.connection[`on${name}`] = (event) => {
            (wrapper[name]) ? wrapper[name](event, on[name]) : on[name](event);
          }
        }

      },

      send: async (data, condition) => {

        const wda = da.parse(data),
              wco = (condition && typeof condition === 'string') ? cq.parse(condition) : condition;

        client.connection.send(JSON.stringify({ data: wda, condition: wco || {} }));

      },

      close: () => {

        state.closed = true;
        clearTimeout(state.timer);

        client.connection.close();

      }

    };

    client.on('message', () => {});

    client.on('close', () => {});

    resolve(client);

  });

};

export { createClient };
