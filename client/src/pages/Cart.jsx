import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCart, updateItem, removeItem, clearCart } from '@/api/cart';
import Navbar from '@/components/Navbar';
import styles from './Cart.module.css';

function Cart() {
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem('token')) return navigate('/login');
    getCart()
      .then((res) => setCart(res.data))
      .catch(() => navigate('/login'))
      .finally(() => setLoading(false));
  }, [navigate]);

  const notifyCart = () => window.dispatchEvent(new Event('cartUpdated'));

  const handleQuantity = async (productId, quantity) => {
    if (quantity < 1) return;
    const res = await updateItem(productId, quantity);
    setCart(res.data);
    notifyCart();
  };

  const handleRemove = async (productId) => {
    const res = await removeItem(productId);
    setCart(res.data);
    notifyCart();
  };

  const handleClear = async () => {
    await clearCart();
    setCart((prev) => ({ ...prev, items: [] }));
    notifyCart();
  };

  if (loading) return <div className={styles.loadingPage}>불러오는 중...</div>;

  const items = cart?.items ?? [];
  const totalPrice = items.reduce((sum, item) => sum + item.price_snapshot * item.quantity, 0);

  return (
    <div className={styles.root}>

      <Navbar />

      <main className={styles.main}>
        <div className={styles.inner}>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>장바구니</h1>
            <span className={styles.countBadge}>{items.length}개 상품</span>
          </div>

          {items.length === 0 ? (
            <div className={styles.empty}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ccc" strokeWidth="1.4">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              <p>장바구니가 비어있습니다.</p>
              <button className={styles.shopBtn} onClick={() => navigate('/')}>쇼핑 계속하기</button>
            </div>
          ) : (
            <div className={styles.layout}>

              {/* 상품 목록 */}
              <div className={styles.itemList}>
                <div className={styles.listHeader}>
                  <span>상품정보</span>
                  <div className={styles.listHeaderRight}>
                    <span>수량</span>
                    <span>금액</span>
                    <button className={styles.clearBtn} onClick={handleClear}>전체삭제</button>
                  </div>
                </div>

                {items.map((item) => (
                  <div key={item.product._id} className={styles.item}>
                    <div className={styles.itemImg} onClick={() => navigate(`/products/${item.product._id}`)}>
                      {item.product.image
                        ? <img src={item.product.image} alt={item.product.name} className={styles.itemImgEl} />
                        : <div className={styles.itemImgEmpty} />
                      }
                    </div>
                    <div className={styles.itemInfo}>
                      <p className={styles.itemCategory}>{item.product.category}</p>
                      <p className={styles.itemName} onClick={() => navigate(`/products/${item.product._id}`)}>
                        {item.product.name}
                      </p>
                      <p className={styles.itemSku}>SKU: {item.product.sku}</p>
                    </div>
                    <div className={styles.quantityControl}>
                      <button className={styles.qtyBtn} onClick={() => handleQuantity(item.product._id, item.quantity - 1)}>−</button>
                      <span className={styles.qtyValue}>{item.quantity}</span>
                      <button className={styles.qtyBtn} onClick={() => handleQuantity(item.product._id, item.quantity + 1)}>+</button>
                    </div>
                    <div className={styles.itemPrice}>
                      {(item.price_snapshot * item.quantity).toLocaleString()}원
                    </div>
                    <button className={styles.removeBtn} onClick={() => handleRemove(item.product._id)}>×</button>
                  </div>
                ))}
              </div>

              {/* 결제 요약 */}
              <div className={styles.summary}>
                <h2 className={styles.summaryTitle}>결제 정보</h2>
                <div className={styles.summaryRow}>
                  <span>상품금액</span>
                  <span>{totalPrice.toLocaleString()}원</span>
                </div>
                <div className={styles.summaryRow}>
                  <span>배송비</span>
                  <span className={styles.free}>무료</span>
                </div>
                <div className={styles.summaryDivider} />
                <div className={styles.summaryTotal}>
                  <span>총 결제금액</span>
                  <span className={styles.totalPrice}>{totalPrice.toLocaleString()}원</span>
                </div>
                <button className={styles.orderBtn} onClick={() => navigate('/order')}>주문하기</button>
                <button className={styles.continueBtn} onClick={() => navigate('/')}>쇼핑 계속하기</button>
              </div>

            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default Cart;
