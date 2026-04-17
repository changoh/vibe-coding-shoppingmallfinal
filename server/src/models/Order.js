const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product:        { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity:       { type: Number, required: true, min: 1 },
  price_snapshot: { type: Number, required: true },   // 주문 당시 가격 보존
  name_snapshot:  { type: String, required: true },   // 주문 당시 상품명 보존
  image_snapshot: { type: String, default: '' },      // 주문 당시 이미지 보존
}, { _id: false });

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  items: [orderItemSchema],

  shipping_address: {
    recipient:   { type: String, required: true },
    phone:       { type: String, required: true },
    postal_code: { type: String, required: true },
    address1:    { type: String, required: true },
    address2:    { type: String, default: '' },
  },

  payment_method: {
    type: String,
    enum: ['card', 'bank_transfer', 'kakao_pay', 'naver_pay'],
    required: true,
  },

  total_price: { type: Number, required: true },

  status: {
    type: String,
    enum: ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'],
    default: 'pending',
  },

  // 포트원 결제 식별자 (서버 사이드 결제 검증에 사용)
  imp_uid:      { type: String },
  merchant_uid: { type: String, unique: true, sparse: true },
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
