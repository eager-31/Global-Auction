import { apiRequest } from './apiClient.js';

export function getAuctions() {
  return apiRequest('/auctions');
}

export function getAuction(id) {
  return apiRequest(`/auctions/${id}`);
}

export function createAuction(payload) {
  return apiRequest('/auctions', { method: 'POST', body: payload });
}
