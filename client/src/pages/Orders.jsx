import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyOrders } from '@/api/orders';
import Navbar from '@/components/Navbar';
import styles from './Orders.module.css';

const STATUS_MAP = {
  pending:   { label: '결제 대기', cls: 'pending' },
  confirmed: { label: '주문 확인', cls: 'confirmed' },
  shipping:  { label: '배송 중',   cls: 'shipping' },
  delivered: { label: '배송 완료', cls: 'delivered' },
  cancelled: { label: '취소됨',   cls: 'cancelled' },
};

const TABS = [
  { key: 'all',       label: '전체' },
  { key: 'pending',   label: '결제 대기' },
  { key: 'confirmed', label: '주문 확인' },
  { key: 'shipping',  label: '배송 중' },
  { key: 'delivered', label: '배송 완료' },
  { key: 'cancelled', label: '취소됨' },
];

const PAYMENT_LABEL = {
  card:          '신용카드',
  kakao_pay:     '카카오페이',
  naver_pay:     '네이버페이',
  bank_transfer: '무통장입금',
};

function formatDate(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

function Orders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    if (!localStorage.getItem('token')) return navigate('/login');
    getMyOrders()
      .then((res) => setOrders(res.data))
      .catch(() => navigate('/login'))
      .finally(() => setLoading(false));
  }, [navigate]);

  if (loading) return <div className={styles.loadingPage}>불러오는 중...</div>;

  const filtered = activeTab === 'all'
    ? orders
    : orders.filter((o) => o.status === activeTab);

  const countOf = (key) =>
    key === 'all' ? orders.length : orders.filter((o) => o.status === key).length;

  return (
    <div className={styles.root}>
      <Navbar />
      <main className={styles.main}>
        <div className={styles.inner}>
          <h1 className={styles.pageTitle}>내 주문 내역</h1>

          {/* 상태 탭 */}
          <div className={styles.tabs}>
            {TABS.map((tab) => (
              <button
                key={tab.key}
                className={`${styles.tab} ${activeTab === tab.key ? styles.tabActive : ''}`}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label}
                <span className={styles.tabCount}>({countOf(tab.key)})</span>
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}>📦</div>
              {activeTab === 'all' ? (
                <>
                  <p className={styles.emptyText}>아직 주문 내역이 없습니다.</p>
                  <button className={styles.shopBtn} onClick={() => navigate('/')}>
                    쇼핑하러 가기
                  </button>
                </>
              ) : (
                <p className={styles.emptyText}>해당 상태의 주문이 없습니다.</p>
              )}
            </div>
          ) : (
            <ul className={styles.list}>
              {filtered.map((order) => {
                const first = order.items[0];
                const extra = order.items.length - 1;
                const status = STATUS_MAP[order.status] ?? { label: order.status, cls: 'pending' };

                return (
                  <li key={order._id} className={styles.card}>
                    <div className={styles.cardHeader}>
                      <span className={styles.date}>{formatDate(order.createdAt)}</span>
                      <span className={`${styles.badge} ${styles[status.cls]}`}>{status.label}</span>
                    </div>

                    <div className={styles.cardBody}>
                      <div className={styles.itemPreview}>
                        {first?.image_snapshot
                          ? <img src={first.image_snapshot} alt={first.name_snapshot} className={styles.itemImg} />
                          : <div className={styles.itemImgEmpty} />
                        }
                        <div className={styles.itemInfo}>
                          <p className={styles.itemName}>
                            {first?.name_snapshot}
                            {extra > 0 && <span className={styles.extra}> 외 {extra}건</span>}
                          </p>
                          <p className={styles.itemMeta}>
                            총 {order.items.reduce((s, i) => s + i.quantity, 0)}개
                            &nbsp;·&nbsp;{PAYMENT_LABEL[order.payment_method] ?? order.payment_method}
                          </p>
                        </div>
                        <span className={styles.totalPrice}>
                          {order.total_price.toLocaleString()}원
                        </span>
                      </div>
                    </div>

                    <div className={styles.cardFooter}>
                      <button
                        className={styles.detailBtn}
                        onClick={() => navigate(`/orders/${order._id}`)}
                      >
                        주문 상세 보기 →
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}

export default Orders;
