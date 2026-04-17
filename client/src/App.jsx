import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from '@/pages/Home';
import Signup from '@/pages/Signup';
import Login from '@/pages/Login';
import ProductCreate from '@/pages/ProductCreate';
import Admin from '@/pages/Admin';
import ProductList from '@/pages/ProductList';
import ProductDetail from '@/pages/ProductDetail';
import Cart from '@/pages/Cart';
import Order from '@/pages/Order';
import OrderComplete from '@/pages/OrderComplete';
import PaymentMobileComplete from '@/pages/PaymentMobileComplete';
import Orders from '@/pages/Orders';
import AdminOrders from '@/pages/AdminOrders';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/products/new" element={<ProductCreate />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/admin/products" element={<ProductList />} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/order" element={<Order />} />
        <Route path="/orders/:id" element={<OrderComplete />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/admin/orders" element={<AdminOrders />} />
        <Route path="/payment/mobile-result" element={<PaymentMobileComplete />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
