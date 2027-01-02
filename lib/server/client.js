import axios from 'axios';

import * as where from './pack.js';
const { common, cq, define } = where;

import { userAgent } from './user-agent.js';

const authHeaderConfigs = {
  bearer: { key: 'Authorization', prefix: 'Bearer ', },
  apiKey: { key: 'X-API-Key', prefix: '', },
};

const conditionKeys = ['select', 'where', 'order', 'limit'];

/* createClient */

const createClient = async (config) => {

  // url validation
  if (!config.url || !config.url.match(/^http[s]?:\/\//)) {
    throw new where.UrlException(`Invalid URL "${config.url}": expected a URL starting with http:// or https://`);
  }

  const headers = { ...userAgent };

  // url
  const encode = (v) => encodeURI(v).replace(/[?#]/g, encodeURIComponent);

  const url = (scope, path) => {

    const url = config.url.replace(/\/$/, ''),
          s = `${scope ?? ''}`,
          p = (!path) ? '' : path.replace(/^\/(.*)\/$/, '$1').split(/\\\//).map(encode).join('%2F');

    // url no app no soto ni denai youni suru
    if ([...s.split(/[/\\]/), ...p.split('/')].some(v => ['.', '..'].includes(v))) {
      throw new where.ClientException('"." and ".." are not allowed in the scope and the condition.');
    }

    return [url, encode(s).replaceAll('/', '%2F'), p].join('/');

  };

  // condition
  const conditionString = async (condition) => {

    if (!condition || typeof condition === 'string') {
      return condition;
    }

    const key = Object.keys(condition).find(v => !conditionKeys.includes(v));

    if (key !== undefined) {
      throw new where.ClientException(`"${key}" is not allowed: expected ${conditionKeys.join(', ')}.`);
    }

    // hensu no irewasure wo tomeru
    if (Object.hasOwn(condition, 'where')) {

      const { where: w } = condition;

      if ((w ?? null) === null) {
        throw new where.ClientException(`"where" must not be ${w}.`);
      }

      const [name] = [w, w.or].flat().flatMap(v => Object.entries(v ?? {})).find(([, v]) => [v].flat().includes(undefined)) ?? [];

      if (name !== undefined) {
        throw new where.ClientException(`"${name}" must not be undefined.`);
      }

    }

    return await new Promise(r => r(cq.string(condition))).catch(err => {
      throw new where.ClientException(err.message, { cause: err });
    });

  };

  // exception (define.status ni nai status ha, options de watasu)
  const createException = (Exception, { status: number, statusText }, debug) => {

    if (Object.values(define.status).some(v => v.number === number)) {
      return new Exception(number, debug);
    }

    const message = [number, statusText].filter(v => v).join(' ');
    return new Exception(define.status.code500.number, debug, { message, status: { code: { number, message } } });

  };

  const throwException = (err) => {

    const { header: xWhereServerException } = where.ServerException,
          { header: xWhereServerError } = where.ServerError;

    const { response } = err;

    // ConnectionException
    if (!response) {
      const { url, method } = err.config ?? {};
      throw new where.ConnectionException(`Could not reach where-server at ${url} (${method?.toUpperCase()})`);
    }

    // ServerException
    if (Object.hasOwn(response.headers, xWhereServerException.toLowerCase())) {

      const debug = decodeURIComponent(response.headers[xWhereServerException.toLowerCase()]) || null;
      throw createException(where.ServerException, response, debug);

    }

    // ServerError
    const debug = Object.hasOwn(response.headers, xWhereServerError.toLowerCase())
      ? decodeURIComponent(response.headers[xWhereServerError.toLowerCase()])
      : null;

    throw createException(where.ServerError, response, debug);

  };

  // date
  const reviver = (k, v) => (common.util.date.isIsoString(v)) ? new Date(v) : v;

  const transformResponse = [(v) => {

    try {
      return JSON.parse(v, reviver);

    } catch(err) {
      return v;
    }

  }];

  const http = axios.create({ transformResponse });

  // refresh (douji no 401 demo, 1 kai dake okuru)
  const state = { refresh: null };

  const refresh = async (authorization) => {

    // hoka no request ga sude ni refresh shiteiru
    if (headers.Authorization !== authorization) {
      return;
    }

    state.refresh ??= client.refresh().finally(() => {
      state.refresh = null;
    });

    await state.refresh;
    // ;;; where.log('The access token has been refreshed successfully.');

  };

  // request
  const request = async (send) => {

    const { Authorization: authorization } = headers;

    const { data: res } = await send().catch(async err => {

      if (err.status !== 401 || !client.autoRefresh || !client.refreshToken) {
        return throwException(err);
      }

      await refresh(authorization);
      return await send().catch(throwException);

    });

    return res;

  };

  const client = {

    ...config,

    set: (k, v) => {
      client[k] = v;
    },

    setHeader: (k, v) => {

      if (!Object.hasOwn(authHeaderConfigs, k)) {
        return;
      }

      const { [k]: c } = authHeaderConfigs;
      headers[c.key] = `${c.prefix}${v}`;

    },

    login: async (user, password, passcode) => {

      try {
        const { data: res } = await http.post(config.url, { user, password, passcode }, { headers });

        client.set('accessToken', res.accessToken);
        client.set('refreshToken', res.refreshToken);

        client.setHeader('bearer', res.accessToken);
        return res;

      } catch(err) {
        return throwException(err);
      }

    },

    refresh: async () => {

      const { refreshToken } = client;

      try {
        const { data: res } = await http.put(config.url, { refreshToken }, { headers });

        client.set('accessToken', res.accessToken);
        client.set('refreshToken', res.refreshToken);

        client.setHeader('bearer', res.accessToken);
        return res;

      } catch(err) {
        return throwException(err);
      }

    },

    get: async (scope, condition) => {

      const cs = await conditionString(condition);

      return await request(() => http.get(url(scope, cs), { headers, data: {} }));

    },

    post: async (scope, data, files) => {

      if (!data) {
        throw new where.ClientException(`No data provided for "${scope}": expected \`WhereDataArray\` or \`WhereDataObject\``);
      }

      // file ga nai baai ha application/json
      if (!files || !files.length) {
        return await request(() => http.post(url(scope), data, { headers }));
      }

      // file ga aru baai ha multipart/form-data
      const formData = new FormData();
      formData.append(define.multipartFormDataKey, JSON.stringify((Array.isArray(data)) ? data : [data]));

      if (files && files.length) {
        // browser no FileList wo Array ni shite imasu.
        [...files].map(v => formData.append(define.filesKey, v));
      }

      return await request(() => http.post(url(scope), formData, { headers }));

    },

    put: async (scope, data, condition, files) => {

      if (!data) {
        throw new where.ClientException(`No data provided for "${scope}": expected \`WhereDataArray\` or \`WhereDataObject\``);
      }

      const cs = await conditionString(condition);

      // file ga nai baai ha application/json
      if (!files || !files.length) {
        return await request(() => http.put(url(scope, cs), data, { headers }));
      }

      // file ga aru baai ha multipart/form-data
      const formData = new FormData();
      formData.append(define.multipartFormDataKey, JSON.stringify((Array.isArray(data)) ? data : [data]));

      if (files && files.length) {
        // browser no FileList wo Array ni shite imasu.
        [...files].map(v => formData.append(define.filesKey, v));
      }

      return await request(() => http.put(url(scope, cs), formData, { headers }));

    },

    delete: async (scope, condition) => {

      const cs = await conditionString(condition);

      return await request(() => http.delete(url(scope, cs), { headers }));

    }

  };

  // accessToken
  if (!['', null, undefined].includes(config.accessToken)) {
    client.setHeader('bearer', config.accessToken);
  }

  // apiKey
  if (!['', null, undefined].includes(config.apiKey)) {
    client.setHeader('apiKey', config.apiKey);
  }

  return client;

};

export { createClient };
