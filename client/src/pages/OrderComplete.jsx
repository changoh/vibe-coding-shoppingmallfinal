import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getOrderById } from '@/api/orders';
import Navbar from '@/components/Navbar';
import styles from './OrderComplete.module.css';

const STATUS_MAP = {
  pending:       { label: '결제 대기', color: '#f59e0b' },
  confirmed:     { label: '주문 확인', color: '#3b82f6' },
  shipping:      { label: '배송 중',   color: '#8b5cf6' },
  delivered:     { label: '배송 완료', color: '#10b981' },
  cancelled:     { label: '취소됨',    color: '#ef4444' },
};

const PAYMENT_MAP = {
  card:          '신용카드',
  kakao_pay:     '카카오페이',
  naver_pay:     '네이버페이',
  bank_transfer: '무통장입금',
};

function OrderComplete() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem('token')) return navigate('/login');
    getOrderById(id)
      .then((res) => setOrder(res.data))
      .catch(() => navigate('/'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) return <div className={styles.loadingPage}>불러오는 중...</div>;
  if (!order) return null;

  const status = STATUS_MAP[order.status] ?? { label: order.status, color: '#888' };
  const addr = order.shipping_address;

  return (
    <div className={styles.root}>
      <Navbar />

      <main className={styles.main}>

        {/* 완료 배너 */}
        <div className={styles.banner}>
          <div className={styles.checkIcon}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <h1 className={styles.bannerTitle}>주문이 완료되었습니다</h1>
          <p className={styles.bannerSub}>주문번호: {order._id}</p>
        </div>

        {/* 주문 요약 */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>주문 정보</h2>
          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>주문일시</span>
            <span className={styles.infoValue}>
              {new Date(order.createdAt).toLocaleString('ko-KR')}
            </span>
          </div>
          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>결제 수단</span>
            <span className={styles.infoValue}>{PAYMENT_MAP[order.payment_method] ?? order.payment_method}</span>
          </div>
          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>총 결제금액</span>
            <span className={styles.infoValue}>{order.total_price.toLocaleString()}원</span>
          </div>
          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>주문 상태</span>
            <span className={styles.statusBadge} style={{ background: `${status.color}18`, color: status.color }}>
              {status.label}
            </span>
          </div>
        </div>

        {/* 배송지 */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>배송지 정보</h2>
          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>받는 분</span>
            <span className={styles.infoValue}>{addr.recipient}</span>
          </div>
          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>연락처</span>
            <span className={styles.infoValue}>{addr.phone}</span>
          </div>
          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>주소</span>
            <span className={styles.infoValue}>
              ({addr.postal_code}) {addr.address1} {addr.address2}
            </span>
          </div>
        </div>

        {/* 주문 상품 */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>주문 상품 ({order.items.length}개)</h2>
          {order.items.map((item, i) => (
            <div key={i} className={styles.item}>
              <div className={styles.itemImg}>
                {item.image_snapshot
                  ? <img src={item.image_snapshot} alt={item.name_snapshot} className={styles.itemImgEl} />
                  : <div className={styles.itemImgEmpty} />
                }
              </div>
              <div>
                <p className={styles.itemName}>{item.name_snapshot}</p>
                <p className={styles.itemMeta}>수량 {item.quantity}개</p>
              </div>
              <span className={styles.itemPrice}>
                {(item.price_snapshot * item.quantity).toLocaleString()}원
              </span>
            </div>
          ))}
        </div>

        {/* 버튼 */}
        <div className={styles.actions}>
          <button className={styles.btnPrimary} onClick={() => navigate('/')}>
            쇼핑 계속하기
          </button>
          <button className={styles.btnSecondary} onClick={() => navigate('/orders')}>
            주문 내역 보기
          </button>
        </div>

      </main>
    </div>
  );
}

export default OrderComplete;
