const Cart = require('../models/Cart');
const Product = require('../models/Product');

// 내 장바구니 조회
const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
    if (!cart) return res.json({ user: req.user.id, items: [], total_price: 0 });
    res.json(cart);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 상품 추가 (이미 있으면 수량 증가)
const addItem = async (req, res) => {
  const { product_id, quantity = 1 } = req.body;
  try {
    const product = await Product.findById(product_id);
    if (!product) return res.status(404).json({ message: '상품을 찾을 수 없습니다.' });

    let cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      cart = new Cart({
        user: req.user.id,
        items: [{ product: product_id, quantity, price_snapshot: product.price }],
      });
    } else {
      const existing = cart.items.find((i) => i.product.toString() === product_id);
      if (existing) {
        existing.quantity += quantity;
      } else {
        cart.items.push({ product: product_id, quantity, price_snapshot: product.price });
      }
    }

    await cart.save();
    await cart.populate('items.product');
    res.status(200).json(cart);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// 수량 변경
const updateItem = async (req, res) => {
  const { quantity } = req.body;
  if (!quantity || quantity < 1) {
    return res.status(400).json({ message: '수량은 1 이상이어야 합니다.' });
  }
  try {
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return res.status(404).json({ message: '장바구니가 없습니다.' });

    const item = cart.items.find((i) => i.product.toString() === req.params.productId);
    if (!item) return res.status(404).json({ message: '장바구니에 없는 상품입니다.' });

    item.quantity = quantity;
    await cart.save();
    await cart.populate('items.product');
    res.json(cart);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// 특정 상품 제거
const removeItem = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return res.status(404).json({ message: '장바구니가 없습니다.' });

    const before = cart.items.length;
    cart.items = cart.items.filter((i) => i.product.toString() !== req.params.productId);
    if (cart.items.length === before) {
      return res.status(404).json({ message: '장바구니에 없는 상품입니다.' });
    }

    await cart.save();
    await cart.populate('items.product');
    res.json(cart);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 장바구니 전체 비우기
const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return res.json({ message: '장바구니가 이미 비어있습니다.' });

    cart.items = [];
    await cart.save();
    res.json({ message: '장바구니를 비웠습니다.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };
