import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import styles from './Admin.module.css';

const MENU_ITEMS = [
  {
    key: 'products',
    label: '상품관리',
    desc: '상품 등록 · 수정 · 삭제',
    path: '/admin/products',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </svg>
    ),
  },
  {
    key: 'users',
    label: '회원관리',
    desc: '회원 조회 · 권한 관리',
    path: '/admin/users',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    key: 'orders',
    label: '주문관리',
    desc: '주문 조회 · 상태 변경',
    path: '/admin/orders',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
        <line x1="3" y1="6" x2="21" y2="6" />
        <path d="M16 10a4 4 0 0 1-8 0" />
      </svg>
    ),
  },
];

function Admin() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    api.get('/auth/me')
      .then((res) => {
        if (res.data.user_type !== 'admin') navigate('/', { replace: true });
        else setUser(res.data);
      })
      .catch(() => navigate('/login', { replace: true }));
  }, [navigate]);

  if (!user) return null;

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.logo} onClick={() => navigate('/')}>HAGO</div>
          <span className={styles.badge}>관리자</span>
          <div className={styles.headerRight}>
            <span className={styles.userName}>{user.username}님</span>
            <button className={styles.backBtn} onClick={() => navigate('/')}>← 홈으로</button>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.inner}>
          <h1 className={styles.title}>관리자 대시보드</h1>
          <p className={styles.sub}>관리할 항목을 선택하세요</p>

          <div className={styles.grid}>
            {MENU_ITEMS.map((item) => (
              <button
                key={item.key}
                className={styles.card}
                onClick={() => navigate(item.path)}
              >
                <div className={styles.cardIcon}>{item.icon}</div>
                <p className={styles.cardLabel}>{item.label}</p>
                <p className={styles.cardDesc}>{item.desc}</p>
                <span className={styles.cardArrow}>→</span>
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

export default Admin;
