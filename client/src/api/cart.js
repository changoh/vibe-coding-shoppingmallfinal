import api from './axios';

export const getCart = () => api.get('/cart');
export const addItem = (product_id, quantity = 1) => api.post('/cart/items', { product_id, quantity });
export const updateItem = (productId, quantity) => api.patch(`/cart/items/${productId}`, { quantity });
export const removeItem = (productId) => api.delete(`/cart/items/${productId}`);
export const clearCart = () => api.delete('/cart');
