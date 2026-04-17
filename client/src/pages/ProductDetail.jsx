import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getProductById } from '@/api/products';
import { getCart, addItem } from '@/api/cart';
import styles from './ProductDetail.module.css';

const TABS = ['상세정보', '리뷰', '상품 Q&A', '반품/교환 정보'];

function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('상세정보');
  const [quantity, setQuantity] = useState(1);
  const [cartCount, setCartCount] = useState(0);
  const [cartItems, setCartItems] = useState([]);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    getProductById(id)
      .then((res) => setProduct(res.data))
      .catch(() => navigate('/', { replace: true }))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    getCart()
      .then((res) => {
        const items = res.data.items ?? [];
        setCartItems(items);
        setCartCount(items.reduce((sum, item) => sum + item.quantity, 0));
      })
      .catch(() => {});
  }, [id]);

  const isInCart = cartItems.some(
    (item) => (item.product._id ?? item.product) === product?._id
  );

  const handleAddToCart = async () => {
    if (!localStorage.getItem('token')) return navigate('/login');
    if (isInCart) return navigate('/cart');
    if (adding) return;
    setAdding(true);
    try {
      await addItem(product._id, quantity);
      window.dispatchEvent(new Event('cartUpdated'));
      navigate('/cart');
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <div className={styles.loadingPage}>불러오는 중...</div>;
  if (!product) return null;

  const totalPrice = (product.price * quantity).toLocaleString();

  return (
    <div className={styles.root}>

      {/* Header */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.logo} onClick={() => navigate('/')}>HAGO</div>
          <div className={styles.navSearch}>
            <input className={styles.searchInput} placeholder="브랜드, 상품을 검색해보세요" />
            <button className={styles.searchBtn}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>
          </div>
          <div className={styles.headerIcons}>
            <button className={styles.iconBtn}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>
            <button className={styles.iconBtn} onClick={() => navigate('/cart')}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              {cartCount > 0 && <span className={styles.cartBadge}>{cartCount}</span>}
            </button>
          </div>
        </div>
      </header>

      {/* Breadcrumb */}
      <div className={styles.breadcrumb}>
        <div className={styles.breadcrumbInner}>
          <button onClick={() => navigate('/')}>홈</button>
          <span>›</span>
          <button onClick={() => navigate('/')}>{product.category}</button>
          <span>›</span>
          <span>{product.name}</span>
        </div>
      </div>

      {/* Main content */}
      <div className={styles.container}>

        {/* Left: Image */}
        <div className={styles.imageSection}>
          <div className={styles.mainImageWrap}>
            {product.image
              ? <img src={product.image} alt={product.name} className={styles.mainImage} />
              : <div className={styles.mainImageEmpty}>No Image</div>
            }
          </div>
          <div className={styles.thumbList}>
            <div className={`${styles.thumb} ${styles.thumbActive}`}>
              {product.image
                ? <img src={product.image} alt="" className={styles.thumbImg} />
                : <div className={styles.thumbEmpty} />
              }
            </div>
          </div>
        </div>

        {/* Right: Info */}
        <div className={styles.infoSection}>

          <p className={styles.categoryTag}>{product.category}</p>
          <h1 className={styles.productName}>{product.name}</h1>
          <p className={styles.skuText}>SKU: {product.sku}</p>

          <div className={styles.priceRow}>
            <span className={styles.price}>{product.price.toLocaleString()}원</span>
          </div>

          <div className={styles.divider} />

          {/* Description */}
          {product.description && (
            <div className={styles.descBox}>
              <p className={styles.descText}>{product.description}</p>
            </div>
          )}

          {/* Quantity */}
          <div className={styles.optionRow}>
            <span className={styles.optionLabel}>수량</span>
            <div className={styles.quantityControl}>
              <button
                className={styles.qtyBtn}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >−</button>
              <span className={styles.qtyValue}>{quantity}</span>
              <button
                className={styles.qtyBtn}
                onClick={() => setQuantity((q) => q + 1)}
              >+</button>
            </div>
          </div>

          <div className={styles.divider} />

          {/* Total */}
          <div className={styles.totalRow}>
            <span className={styles.totalLabel}>총 상품금액</span>
            <span className={styles.totalPrice}>{totalPrice}원</span>
          </div>

          {/* Action buttons */}
          <div className={styles.actionBtns}>
            <button className={styles.cartBtn} onClick={handleAddToCart} disabled={adding}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              {adding ? '담는 중...' : isInCart ? '장바구니 보기' : '장바구니 담기'}
            </button>
            <button className={styles.buyBtn}>구매하기</button>
          </div>

          {/* Delivery info */}
          <div className={styles.deliveryInfo}>
            <div className={styles.deliveryRow}>
              <span className={styles.deliveryLabel}>배송</span>
              <span className={styles.deliveryValue}>무료배송 · 당일출고</span>
            </div>
            <div className={styles.deliveryRow}>
              <span className={styles.deliveryLabel}>반품/교환</span>
              <span className={styles.deliveryValue}>무료 반품 · 무료 교환</span>
            </div>
          </div>

        </div>
      </div>

      {/* Tabs */}
      <div className={styles.tabsWrap}>
        <div className={styles.tabs}>
          {TABS.map((tab) => (
            <button
              key={tab}
              className={`${styles.tab} ${activeTab === tab ? styles.tabActive : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div className={styles.tabContent}>
        {activeTab === '상세정보' && (
          <div className={styles.detailContent}>
            {product.image && (
              <img src={product.image} alt={product.name} className={styles.detailImage} />
            )}
            {product.description
              ? <p className={styles.detailDesc}>{product.description}</p>
              : <p className={styles.detailEmpty}>등록된 상세정보가 없습니다.</p>
            }
          </div>
        )}
        {activeTab !== '상세정보' && (
          <div className={styles.tabEmpty}>등록된 내용이 없습니다.</div>
        )}
      </div>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <p className={styles.footerLogo}>HAGO</p>
          <p className={styles.footerText}>© 2024 HAGO Corp. All rights reserved.</p>
        </div>
      </footer>

    </div>
  );
}

export default ProductDetail;
