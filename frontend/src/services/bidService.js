import { apiRequest } from './apiClient.js';

export function placeBid(auctionId, amount) {
  return apiRequest('/bids', { method: 'POST', body: { auctionId, amount } });
}
