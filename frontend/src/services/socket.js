import { io } from 'socket.io-client';

import { API_BASE_URL } from '../config.js';

let socket = null;

// One shared connection for the whole app. Components subscribe and
// unsubscribe through useAuctionSocket rather than opening their own.
export function getSocket() {
  if (!socket) {
    socket = io(API_BASE_URL || '/', { path: '/socket.io' });
  }
  return socket;
}
