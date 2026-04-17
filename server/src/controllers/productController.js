const Product = require('../models/Product');

const getProducts = async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: '상품을 찾을 수 없습니다.' });
    }
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createProduct = async (req, res) => {
  const { sku, name, price, category, image, description } = req.body;
  try {
    const product = new Product({ sku, name, price, category, image, description });
    const savedProduct = await product.save();
    res.status(201).json(savedProduct);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: '이미 사용 중인 SKU입니다.' });
    }
    res.status(400).json({ message: err.message });
  }
};

const updateProduct = async (req, res) => {
  const { sku, name, price, category, image, description } = req.body;
  const updates = {};

  if (sku !== undefined) updates.sku = sku;
  if (name !== undefined) updates.name = name;
  if (price !== undefined) updates.price = price;
  if (category !== undefined) updates.category = category;
  if (image !== undefined) updates.image = image;
  if (description !== undefined) updates.description = description;

  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );
    if (!product) {
      return res.status(404).json({ message: '상품을 찾을 수 없습니다.' });
    }
    res.json(product);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: '이미 사용 중인 SKU입니다.' });
    }
    res.status(400).json({ message: err.message });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: '상품을 찾을 수 없습니다.' });
    }
    res.json({ message: '상품이 삭제되었습니다.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct };
