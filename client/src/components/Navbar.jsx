import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { getCart } from '@/api/cart';
import styles from './Navbar.module.css';

function Navbar() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api.get('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => localStorage.removeItem('token'));
  }, []);

  const refreshCartCount = () => {
    if (!localStorage.getItem('token')) return;
    getCart()
      .then((res) => {
        const count = res.data.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
        setCartCount(count);
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshCartCount();
    window.addEventListener('cartUpdated', refreshCartCount);
    return () => window.removeEventListener('cartUpdated', refreshCartCount);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setDropdownOpen(false);
  };

  return (
    <>
      {/* Top announcement bar */}
      <div className={styles.topBar}>
        <div className={styles.topBarInner}>
          <span className={styles.topBarText}>무료배송 · 무료반품 · 당일출고</span>
          <div className={styles.topBarRight}>
            {user ? (
              <span className={styles.topBarUser}>{user.username}님</span>
            ) : (
              <button className={styles.topBarBtn} onClick={() => navigate('/login')}>로그인</button>
            )}
            <span className={styles.topBarDivider}>|</span>
            <button className={styles.topBarBtn}>고객센터</button>
          </div>
        </div>
      </div>

      {/* Main navbar */}
      <header className={styles.navbar}>
        <div className={styles.navInner}>
          <div className={styles.navLogo} onClick={() => navigate('/')}>HAGO</div>

          <div className={styles.navSearch}>
            <input className={styles.searchInput} placeholder="브랜드, 상품을 검색해보세요" />
            <button className={styles.searchBtn}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>
          </div>

          <div className={styles.navRight}>
            {user ? (
              <div className={styles.userMenu} ref={dropdownRef}>
                <button
                  className={styles.greetingBtn}
                  onClick={() => setDropdownOpen((p) => !p)}
                >
                  {user.username}님 환영합니다 ▾
                </button>
                {dropdownOpen && (
                  <div className={styles.dropdown}>
                    <button
                      className={styles.dropdownItem}
                      onClick={() => { navigate('/orders'); setDropdownOpen(false); }}
                    >
                      내 주문 목록
                    </button>
                    <button className={styles.dropdownItem} onClick={handleLogout}>
                      로그아웃
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button className={styles.navLoginBtn} onClick={() => navigate('/login')}>
                로그인
              </button>
            )}
            {user?.user_type === 'admin' && (
              <button className={styles.adminBtn} onClick={() => navigate('/admin')}>
                관리자
              </button>
            )}
            <button className={styles.newProductBtn} onClick={() => navigate('/products/new')}>
              새상품 등록하기
            </button>
            <button className={styles.iconBtn}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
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
    </>
  );
}

export default Navbar;
