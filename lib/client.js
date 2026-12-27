import * as where from '@where-org/where-common';
const { ConnectionException, UrlException, ServerException, ServerError } = where;

import * as server from './server/index.js';
import * as socket from './socket/index.js';

const { parse, string } = where.cq,
      cq = { parse, string };

const createClient = async (config) => {

  return await server.createClient(config).catch(async (err) => {

    if (err instanceof where.UrlException) {
      return await socket.createClient(config);
    }

    throw err;

  });

};

export {
  createClient, server, socket, cq, ConnectionException, UrlException, ServerException,  ServerError, 
};
