import type { w3cwebsocket as Websocket } from 'websocket';

import type * as Where from '@where-org/where-common';

// lib/server/client.js

// ServerClientToken
export type ServerClientToken = {
  accessToken : string,
  refreshToken: string,
  [key: string]: any,
};

// ServerClientConfig
export type ServerClientConfig = {

  url          : string,
  accessToken? : string,
  refreshToken?: string,
  apiKey?      : string,
  autoRefresh? : boolean,

  [key: string]: any,

};

// ServerClientScope
export type ServerClientScope = string;

// ServerClientFile
export type ServerClientFile = Blob;

// ServerClientFiles
export type ServerClientFiles = Iterable<ServerClientFile> & { readonly length: number };

// ServerClientHeader
export type ServerClientHeader = 'bearer' | 'apiKey';

// ServerClient
export interface ServerClient extends ServerClientConfig {

  set
    (key: string, value: any): void;

  setHeader
    (key: ServerClientHeader, value: string): void;

  login
    (user: string, password: string, passcode?: string): Promise<ServerClientToken>;

  refresh
    (): Promise<ServerClientToken>;

  get <T = Where.DataObject>
    (scope: ServerClientScope, condition?: Where.ConditionQuery): Promise<Where.DataArray<T>>;

  post <T = Where.DataObject, U = Where.DataObject>
    (scope: ServerClientScope, data: Where.DataArray<T> | T, files?: ServerClientFiles): Promise<Where.DataArray<U>>;

  put <T = Where.DataObject, U = Where.DataObject>
    (scope: ServerClientScope, data: Where.DataArray<T> | T, condition: Where.ConditionQuery, files?: ServerClientFiles): Promise<Where.DataArray<U>>;

  delete <T = Where.DataObject>
    (scope: ServerClientScope, condition: Where.ConditionQuery): Promise<Where.DataArray<T>>;

}

// ServerCreateClient
export type ServerCreateClient = (config: ServerClientConfig) => Promise<ServerClient>;

// Server
export type Server = {
  createClient: ServerCreateClient,
};

// lib/socket/client.js

// SocketClientConfig
export type SocketClientConfig = {

  url         : string,
  group?      : string,
  user?       : string,
  subProtocol?: string,
  origin?     : string,
  reconnect?  : boolean,

  [option: string]: string | boolean | undefined,

};

// SocketClientAttribute
export type SocketClientAttribute = {
  app: string, group: string, user: string, [option: string]: string,
};

// SocketClientState
export type SocketClientState = number;

// SocketClient
export interface SocketClient {

  readonly attribute: SocketClientAttribute;
  readonly connection: Websocket;

  state
    (): SocketClientState;

  on
    (name: string, cb: (data: any) => void): void;

  send <T = Where.DataObject>
    (data: Where.DataArray<T> | T, condition?: Where.ConditionQuery): Promise<void>;

  close
    (): void;

}

// SocketCreateClient
export type SocketCreateClient = (config: SocketClientConfig) => Promise<SocketClient>;

// lib/socket/emitter.js

// SocketEmitter
export interface SocketEmitter {

  state
    (): SocketClientState;

  on
    (event: string, cb: (...args: any[]) => void): void;

  once
    (event: string, cb: (...args: any[]) => void): Promise<void>;

  off
    (event: string, cb: (...args: any[]) => void): Promise<void>;

  emit
    (event: string, ...args: any[]): Promise<void>;

  close
    (): void;

}

// SocketCreateEmitter
export type SocketCreateEmitter = (config: SocketClientConfig) => Promise<SocketEmitter>;

// Socket
export type Socket = {
  createClient: SocketCreateClient, createEmitter: SocketCreateEmitter,
};

// lib/client.js

// CreateClient
export type CreateClient = <T = ServerClient | SocketClient>
  (config: ServerClientConfig | SocketClientConfig) => Promise<T>;

// Cq - where.cq
export type Cq = Where.Cq;

// const
export declare const createClient: CreateClient;
export declare const server: Server;
export declare const socket: Socket;
export declare const cq: Cq;
