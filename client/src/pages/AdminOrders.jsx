import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllOrders, updateOrderStatus } from '@/api/orders';
import { getMe } from '@/api/auth';
import Navbar from '@/components/Navbar';
import styles from './AdminOrders.module.css';

const STATUS_MAP = {
  pending:   { label: '결제 대기', cls: 'pending' },
  confirmed: { label: '주문 확인', cls: 'confirmed' },
  shipping:  { label: '배송 중',   cls: 'shipping' },
  delivered: { label: '배송 완료', cls: 'delivered' },
  cancelled: { label: '취소됨',   cls: 'cancelled' },
};

const STATUS_OPTIONS = [
  { value: 'pending',   label: '결제 대기' },
  { value: 'confirmed', label: '주문 확인' },
  { value: 'shipping',  label: '배송 중' },
  { value: 'delivered', label: '배송 완료' },
  { value: 'cancelled', label: '취소됨' },
];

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
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function AdminOrders() {
  const navigate = useNavigate();
  const [orders, setOrders]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    if (!localStorage.getItem('token')) return navigate('/login');

    getMe()
      .then((res) => {
        if (res.data.user_type !== 'admin') return navigate('/');
        return getAllOrders();
      })
      .then((res) => res && setOrders(res.data))
      .catch(() => navigate('/'))
      .finally(() => setLoading(false));
  }, [navigate]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      setOrders((prev) =>
        prev.map((o) => o._id === orderId ? { ...o, status: newStatus } : o)
      );
    } catch {
      alert('상태 변경에 실패했습니다.');
    }
  };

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
          <div className={styles.pageHeader}>
            <h1 className={styles.pageTitle}>주문 관리</h1>
            <span className={styles.totalCount}>총 {orders.length}건</span>
          </div>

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

          {/* 테이블 */}
          {filtered.length === 0 ? (
            <div className={styles.empty}>
              <p>{activeTab === 'all' ? '아직 주문이 없습니다.' : '해당 상태의 주문이 없습니다.'}</p>
            </div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>주문번호</th>
                    <th>주문일시</th>
                    <th>주문자</th>
                    <th>상품</th>
                    <th>결제금액</th>
                    <th>결제수단</th>
                    <th>상태</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((order) => {
                    const first = order.items[0];
                    const extra = order.items.length - 1;
                    const status = STATUS_MAP[order.status] ?? { label: order.status, cls: 'pending' };

                    return (
                      <tr key={order._id} className={styles.row}>
                        <td className={styles.orderId}>
                          #{order._id.slice(-8).toUpperCase()}
                        </td>
                        <td className={styles.date}>{formatDate(order.createdAt)}</td>
                        <td className={styles.user}>
                          <span className={styles.username}>{order.user?.username ?? '-'}</span>
                          <span className={styles.email}>{order.user?.email ?? ''}</span>
                        </td>
                        <td className={styles.product}>
                          {first?.name_snapshot}
                          {extra > 0 && <span className={styles.extra}> 외 {extra}건</span>}
                        </td>
                        <td className={styles.price}>
                          {order.total_price.toLocaleString()}원
                        </td>
                        <td className={styles.payment}>
                          {PAYMENT_LABEL[order.payment_method] ?? order.payment_method}
                        </td>
                        <td>
                          <select
                            className={`${styles.statusSelect} ${styles[status.cls]}`}
                            value={order.status}
                            onChange={(e) => handleStatusChange(order._id, e.target.value)}
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default AdminOrders;
