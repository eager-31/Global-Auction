import mongoose from 'mongoose';

const auctionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    default: '',
    trim: true,
  },
  // "/uploads/<id>.<ext>" or an absolute URL; empty => placeholder image.
  imageUrl: {
    type: String,
    default: '',
    trim: true,
  },
  sellerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  startPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  // Starts at startPrice, so the first bid must beat the asking price.
  currentBid: {
    type: Number,
    required: true,
    min: 0,
  },
  endTime: {
    type: Date,
    required: true,
  },
  status: {
    type: String,
    enum: ['active', 'closed'],
    default: 'active',
    index: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

auctionSchema.methods.isOwnedBy = function isOwnedBy(userId) {
  return this.sellerId.toString() === String(userId);
};

export default mongoose.model('Auction', auctionSchema);
