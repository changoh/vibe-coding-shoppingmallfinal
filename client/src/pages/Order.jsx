import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCart } from '@/api/cart';
import { createOrder } from '@/api/orders';
import { getMe } from '@/api/auth';
import Navbar from '@/components/Navbar';
import styles from './Order.module.css';

const PAYMENT_OPTIONS = [
  { value: 'card',          label: '신용카드',   icon: '💳' },
  { value: 'kakao_pay',     label: '카카오페이', icon: '🟡' },
  { value: 'naver_pay',     label: '네이버페이', icon: '🟢' },
  { value: 'bank_transfer', label: '무통장입금', icon: '🏦' },
];

// 포트원 V2 설정 (콘솔 > 결제 연동 > 연동 정보에서 확인)
const STORE_ID   = 'store-d9e13713-c2dc-4b28-a4c2-b034c4a1ed51';
const CHANNEL_KEY = 'channel-key-55b97790-1214-42c5-a851-80ed2b28ce70';

// 결제 수단 → 포트원 V2 payMethod 매핑
const PAY_METHOD_MAP = {
  card:          { payMethod: 'CARD' },
  kakao_pay:     { payMethod: 'EASY_PAY', easyPay: { easyPayProvider: 'KAKAOPAY' } },
  naver_pay:     { payMethod: 'EASY_PAY', easyPay: { easyPayProvider: 'NAVERPAY' } },
  bank_transfer: { payMethod: 'VIRTUAL_ACCOUNT' },
};

function Order() {
  const navigate = useNavigate();
  const [cart, setCart]         = useState(null);
  const [user, setUser]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [orderError, setOrderError] = useState(null);

  const [form, setForm] = useState({
    recipient:   '',
    phone:       '',
    postal_code: '',
    address1:    '',
    address2:    '',
  });
  const [paymentMethod, setPaymentMethod] = useState('card');

  useEffect(() => {
    if (!localStorage.getItem('token')) return navigate('/login');

    // 장바구니 + 유저 정보 병렬 조회
    Promise.all([getCart(), getMe()])
      .then(([cartRes, meRes]) => {
        if (!cartRes.data.items || cartRes.data.items.length === 0) {
          return navigate('/cart');
        }
        setCart(cartRes.data);
        setUser(meRes.data);
      })
      .catch(() => navigate('/login'))
      .finally(() => setLoading(false));
  }, [navigate]);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const isFormValid =
    form.recipient && form.phone && form.postal_code && form.address1;

  const handlePayment = async () => {
    if (!isFormValid || submitting) return;

    if (!window.PortOne) {
      alert('결제 모듈을 불러오는 중입니다. 잠시 후 다시 시도해주세요.');
      return;
    }

    const merchant_uid = `hagoorder_${Date.now()}`;

    const orderName =
      items.length === 1
        ? items[0].product.name
        : `${items[0].product.name} 외 ${items.length - 1}건`;

    // 모바일 결제 리디렉션 시 필요한 주문 데이터를 임시 저장
    sessionStorage.setItem(
      'pendingOrder',
      JSON.stringify({ form, paymentMethod, merchant_uid })
    );

    setSubmitting(true);

    try {
      const response = await window.PortOne.requestPayment({
        storeId:     STORE_ID,
        channelKey:  CHANNEL_KEY,
        paymentId:   merchant_uid,
        orderName,
        totalAmount: totalPrice,
        currency:    'CURRENCY_KRW',
        ...PAY_METHOD_MAP[paymentMethod],
        customer: {
          email:       user?.email ?? '',
          fullName:    form.recipient,
          phoneNumber: form.phone,
          address: {
            addressLine1: form.address1,
            addressLine2: form.address2,
            zipcode:      form.postal_code,
          },
        },
        redirectUrl: `${window.location.origin}/payment/mobile-result`,
      });

      // PC 환경: response 즉시 반환 (모바일은 redirectUrl로 이동)
      sessionStorage.removeItem('pendingOrder');

      if (response?.code) {
        // 결제 실패 또는 사용자 취소
        setOrderError(response.message || '결제에 실패했습니다.');
        setSubmitting(false);
        return;
      }

      // 결제 성공 → 서버에 주문 생성
      const res = await createOrder({
        shipping_address: form,
        payment_method:   paymentMethod,
        merchant_uid:     response.paymentId,
      });
      window.dispatchEvent(new Event('cartUpdated'));
      navigate(`/orders/${res.data._id}`);
    } catch (err) {
      sessionStorage.removeItem('pendingOrder');
      setOrderError(err.response?.data?.message ?? '주문 생성에 실패했습니다.');
      setSubmitting(false);
    }
  };

  if (loading) return <div className={styles.loadingPage}>불러오는 중...</div>;

  const items      = cart?.items ?? [];
  const totalPrice = items.reduce((sum, i) => sum + i.price_snapshot * i.quantity, 0);

  if (orderError) {
    return (
      <div className={styles.root}>
        <Navbar />
        <main className={styles.main}>
          <div className={styles.errorBanner}>
            <div className={styles.errorIcon}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </div>
            <h1 className={styles.errorTitle}>주문에 실패했습니다</h1>
            <p className={styles.errorMsg}>{orderError}</p>
          </div>
          <div className={styles.errorActions}>
            <button className={styles.retryBtn} onClick={() => setOrderError(null)}>
              다시 시도하기
            </button>
            <button className={styles.homeBtn} onClick={() => navigate('/')}>
              홈으로 돌아가기
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <Navbar />

      {/* 진행 단계 */}
      <div className={styles.progress}>
        <div className={styles.progressInner}>
          <div className={`${styles.progressStep} ${styles.done}`}>
            <div className={styles.progressDot}>✓</div>
            <span>장바구니</span>
          </div>
          <div className={styles.progressArrow} />
          <div className={`${styles.progressStep} ${styles.active}`}>
            <div className={styles.progressDot}>2</div>
            <span>주문 / 결제</span>
          </div>
          <div className={styles.progressArrow} />
          <div className={styles.progressStep}>
            <div className={styles.progressDot}>3</div>
            <span>주문 완료</span>
          </div>
        </div>
      </div>

      <main className={styles.main}>
        <h1 className={styles.pageTitle}>주문 / 결제</h1>

        <div className={styles.layout}>

          {/* ── 왼쪽 ── */}
          <div>

            {/* 주문 상품 */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <div className={styles.sectionNum}>1</div>
                <h2 className={styles.sectionTitle}>주문 상품 ({items.length}개)</h2>
              </div>
              <div className={styles.itemList}>
                {items.map((item) => (
                  <div key={item.product._id} className={styles.item}>
                    <div className={styles.itemImg}>
                      {item.product.image
                        ? <img src={item.product.image} alt={item.product.name} className={styles.itemImgEl} />
                        : <div className={styles.itemImgEmpty} />
                      }
                    </div>
                    <div className={styles.itemInfo}>
                      <p className={styles.itemName}>{item.product.name}</p>
                      <p className={styles.itemMeta}>{item.product.category} · {item.quantity}개</p>
                    </div>
                    <span className={styles.itemPrice}>
                      {(item.price_snapshot * item.quantity).toLocaleString()}원
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 배송지 정보 */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <div className={styles.sectionNum}>2</div>
                <h2 className={styles.sectionTitle}>배송지 정보</h2>
              </div>
              <div className={styles.form}>
                <div className={styles.formRow}>
                  <div className={styles.fieldWrap}>
                    <label className={styles.label}>받는 분</label>
                    <input
                      className={styles.input}
                      name="recipient"
                      value={form.recipient}
                      onChange={handleChange}
                      placeholder="이름을 입력하세요"
                    />
                  </div>
                  <div className={styles.fieldWrap}>
                    <label className={styles.label}>연락처</label>
                    <input
                      className={styles.input}
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="010-0000-0000"
                    />
                  </div>
                </div>
                <div className={styles.formRowFull}>
                  <label className={styles.label}>우편번호</label>
                  <input
                    className={styles.input}
                    name="postal_code"
                    value={form.postal_code}
                    onChange={handleChange}
                    placeholder="우편번호"
                  />
                </div>
                <div className={styles.formRowFull}>
                  <label className={styles.label}>주소</label>
                  <input
                    className={styles.input}
                    name="address1"
                    value={form.address1}
                    onChange={handleChange}
                    placeholder="기본 주소"
                  />
                </div>
                <div className={styles.formRowFull}>
                  <label className={styles.label}>상세 주소 <span style={{ color: '#ccc', fontWeight: 400 }}>(선택)</span></label>
                  <input
                    className={styles.input}
                    name="address2"
                    value={form.address2}
                    onChange={handleChange}
                    placeholder="동/호수, 건물명 등"
                  />
                </div>
              </div>
            </div>

            {/* 결제 수단 */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <div className={styles.sectionNum}>3</div>
                <h2 className={styles.sectionTitle}>결제 수단</h2>
              </div>
              <div className={styles.paymentOptions}>
                {PAYMENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    className={`${styles.paymentOption} ${paymentMethod === opt.value ? styles.paymentOptionActive : ''}`}
                    onClick={() => setPaymentMethod(opt.value)}
                  >
                    <div className={styles.paymentIconWrap}>{opt.icon}</div>
                    {opt.label}
                    <div className={styles.paymentCheck}>
                      <div className={styles.paymentCheckDot} />
                    </div>
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* ── 오른쪽: 결제 요약 ── */}
          <div className={styles.summary}>
            <h2 className={styles.summaryTitle}>결제 정보</h2>

            {/* 상품 미리보기 */}
            <div className={styles.summaryItems}>
              {items.map((item) => (
                <div key={item.product._id} className={styles.summaryItem}>
                  <div className={styles.summaryItemImg}>
                    {item.product.image
                      ? <img src={item.product.image} alt={item.product.name} className={styles.summaryItemImgEl} />
                      : <div className={styles.summaryItemImgEmpty} />
                    }
                  </div>
                  <span className={styles.summaryItemName}>
                    {item.product.name}
                    <span style={{ color: '#bbb', fontWeight: 400 }}> ×{item.quantity}</span>
                  </span>
                  <span className={styles.summaryItemPrice}>
                    {(item.price_snapshot * item.quantity).toLocaleString()}원
                  </span>
                </div>
              ))}
            </div>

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
              <span className={styles.summaryTotalLabel}>총 결제금액</span>
              <span className={styles.totalPrice}>{totalPrice.toLocaleString()}원</span>
            </div>

            <button
              className={styles.submitBtn}
              onClick={handlePayment}
              disabled={!isFormValid || submitting}
            >
              {submitting ? '결제 처리 중...' : `${totalPrice.toLocaleString()}원 결제하기`}
            </button>
            <p className={styles.agreeText}>
              주문 내용을 확인하였으며<br />
              구매 진행에 동의합니다.
            </p>
          </div>

        </div>
      </main>
    </div>
  );
}

export default Order;
