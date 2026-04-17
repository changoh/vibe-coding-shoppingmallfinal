const Order = require('../models/Order');
const Cart = require('../models/Cart');

// 포트원 V2: API Secret으로 결제 정보 조회 (별도 토큰 발급 불필요)
const getPortOnePayment = async (paymentId) => {
  const res = await fetch(`https://api.portone.io/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `PortOne ${process.env.PORTONE_V2_SECRET}` },
  });
  const data = await res.json();
  if (data.code) throw new Error(`포트원 결제 조회 실패: ${data.message}`);
  return data;
};

// 주문 생성 (장바구니 → 주문)
const createOrder = async (req, res) => {
  const { shipping_address, payment_method, merchant_uid } = req.body;
  try {
    // ① 배송지 필수 필드 검증
    const REQUIRED_ADDRESS_FIELDS = ['recipient', 'phone', 'postal_code', 'address1'];
    const missing = REQUIRED_ADDRESS_FIELDS.filter(f => !shipping_address?.[f]?.trim());
    if (missing.length > 0) {
      return res.status(400).json({ message: `배송지 정보를 입력해주세요: ${missing.join(', ')}` });
    }

    // ② 결제 수단 검증
    const VALID_PAYMENT_METHODS = ['card', 'bank_transfer', 'kakao_pay', 'naver_pay'];
    if (!VALID_PAYMENT_METHODS.includes(payment_method)) {
      return res.status(400).json({ message: '유효하지 않은 결제 수단입니다.' });
    }

    // ③ 중복 주문 체크
    if (merchant_uid) {
      const duplicate = await Order.findOne({ merchant_uid });
      if (duplicate) {
        return res.status(409).json({ message: '이미 처리된 주문입니다.' });
      }
    }

    const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: '장바구니가 비어있습니다.' });
    }

    const items = cart.items.map((item) => ({
      product:        item.product._id,
      quantity:       item.quantity,
      price_snapshot: item.price_snapshot,
      name_snapshot:  item.product.name,
      image_snapshot: item.product.image ?? '',
    }));

    const total_price = items.reduce(
      (sum, item) => sum + item.price_snapshot * item.quantity, 0
    );

    // ④ 포트원 V2 결제 검증
    if (merchant_uid) {
      const payment = await getPortOnePayment(merchant_uid);

      if (payment.amount.total !== total_price) {
        return res.status(400).json({ message: '결제 금액이 일치하지 않습니다.' });
      }
      const allowedStatuses = payment_method === 'bank_transfer'
        ? ['VIRTUAL_ACCOUNT_ISSUED', 'PAID']
        : ['PAID'];
      if (!allowedStatuses.includes(payment.status)) {
        return res.status(400).json({ message: `유효하지 않은 결제 상태입니다: ${payment.status}` });
      }
    }

    const order = await Order.create({
      user: req.user.id,
      items,
      shipping_address,
      payment_method,
      total_price,
      ...(merchant_uid && { merchant_uid }),
    });

    // 주문 완료 후 장바구니 비우기
    cart.items = [];
    await cart.save();

    res.status(201).json(order);
  } catch (err) {
    console.error('[createOrder]', err);
    const isPortOneError = err.message?.startsWith('포트원 결제 조회 실패');
    res.status(isPortOneError ? 502 : 400).json({ message: err.message });
  }
};

// 내 주문 목록
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 주문 상세
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user.id });
    if (!order) return res.status(404).json({ message: '주문을 찾을 수 없습니다.' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 주문 취소 (pending 상태만 가능)
const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user.id });
    if (!order) return res.status(404).json({ message: '주문을 찾을 수 없습니다.' });
    if (order.status !== 'pending') {
      return res.status(400).json({ message: '결제 대기 중인 주문만 취소할 수 있습니다.' });
    }
    order.status = 'cancelled';
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// [관리자] 전체 주문 목록
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('user', 'username email')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// [관리자] 주문 상태 변경
const updateOrderStatus = async (req, res) => {
  const { status } = req.body;
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: '주문을 찾을 수 없습니다.' });
    order.status = status;
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
};
