import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createOrder } from '@/api/orders';
import styles from './PaymentMobileComplete.module.css';

/**
 * 모바일 환경에서 PortOne.requestPayment의 redirectUrl로 리디렉션된 후 처리하는 페이지.
 * 포트원 V2는 결제 완료 시 아래 쿼리 파라미터를 붙여 이 페이지로 이동시킵니다.
 *   - payment_id:  결제 고유번호 (성공 시)
 *   - code:        오류 코드 (실패 시)
 *   - message:     오류 메시지 (실패 시)
 */
function PaymentMobileComplete() {
  const navigate = useNavigate();
  const [status, setStatus]   = useState('processing'); // 'processing' | 'fail'
  const [message, setMessage] = useState('');

  useEffect(() => {
    const params     = new URLSearchParams(window.location.search);
    const payment_id = params.get('payment_id');
    const errorCode  = params.get('code');
    const errorMsg   = params.get('message');

    // 결제 실패 또는 사용자 취소
    if (errorCode || !payment_id) {
      sessionStorage.removeItem('pendingOrder');
      setStatus('fail');
      setMessage(errorMsg ?? '결제가 취소되었습니다.');
      return;
    }

    // Order 페이지에서 저장한 주문 데이터 복원
    const raw = sessionStorage.getItem('pendingOrder');
    if (!raw) {
      setStatus('fail');
      setMessage('주문 정보를 찾을 수 없습니다. 다시 시도해주세요.');
      return;
    }

    const { form, paymentMethod } = JSON.parse(raw);
    sessionStorage.removeItem('pendingOrder');

    // 서버에 주문 생성
    createOrder({
      shipping_address: form,
      payment_method:   paymentMethod,
      merchant_uid:     payment_id,
    })
      .then((res) => {
        window.dispatchEvent(new Event('cartUpdated'));
        navigate(`/orders/${res.data._id}`, { replace: true });
      })
      .catch((err) => {
        setStatus('fail');
        setMessage(err.response?.data?.message ?? '주문 생성에 실패했습니다.');
      });
  }, [navigate]);

  return (
    <div className={styles.root}>
      {status === 'processing' && (
        <div className={styles.box}>
          <div className={styles.spinner} />
          <p className={styles.text}>결제를 확인하고 있습니다...</p>
        </div>
      )}
      {status === 'fail' && (
        <div className={styles.box}>
          <div className={styles.failIcon}>✕</div>
          <p className={styles.failMsg}>{message}</p>
          <button className={styles.btn} onClick={() => navigate('/order')}>
            다시 시도하기
          </button>
        </div>
      )}
    </div>
  );
}

export default PaymentMobileComplete;
