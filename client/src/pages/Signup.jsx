import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import styles from './Signup.module.css';

const TERMS = [
  { id: 'age',       label: '[필수] 만 14세 이상입니다',                          required: true,  hasArrow: false },
  { id: 'terms',     label: '[필수] 쿠팡 이용약관 동의',                          required: true,  hasArrow: true  },
  { id: 'finance',   label: '[필수] 전자금융거래 이용약관 동의',                   required: true,  hasArrow: true  },
  { id: 'privacy',   label: '[필수] 개인정보 제3자 제공 동의',                    required: true,  hasArrow: true  },
  { id: 'marketing', label: '[선택] 마케팅 목적의 개인정보 수집 및 이용 동의',    required: false, hasArrow: true  },
  { id: 'ad',        label: '[선택] 광고성 정보 수신 동의',                       required: false, hasArrow: true  },
  { id: 'adEmail',   label: '[선택] 이메일 수신 동의',                            required: false, hasArrow: false, indent: true },
  { id: 'adSms',     label: '[선택] SMS, SNS 수신 동의',                          required: false, hasArrow: false, indent: true },
  { id: 'adPush',    label: '[선택] 앱 푸시 수신 동의',                           required: false, hasArrow: false, indent: true },
];

function Signup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: '',
    password: '',
    passwordConfirm: '',
    username: '',
  });

  const [agreed, setAgreed] = useState(
    Object.fromEntries(TERMS.map((t) => [t.id, false]))
  );
  const [agreeAll, setAgreeAll] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleAgreeAll = (e) => {
    const checked = e.target.checked;
    setAgreeAll(checked);
    setAgreed(Object.fromEntries(TERMS.map((t) => [t.id, checked])));
  };

  const handleAgreeTerm = (id, checked) => {
    const next = { ...agreed, [id]: checked };
    setAgreed(next);
    setAgreeAll(TERMS.every((t) => next[t.id]));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.password !== form.passwordConfirm) {
      return setError('비밀번호가 일치하지 않습니다.');
    }

    const requiredTerms = TERMS.filter((t) => t.required);
    if (!requiredTerms.every((t) => agreed[t.id])) {
      return setError('필수 약관에 모두 동의해주세요.');
    }

    setLoading(true);
    try {
      await api.post('/users', {
        email: form.email,
        username: form.username,
        password: form.password,
        user_type: 'customer',
      });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || '회원가입에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <form className={styles.form} onSubmit={handleSubmit}>

        {/* 로고 */}
        <div className={styles.logo}>
          <span className={styles.logoC}>c</span>
          <span className={styles.logoO1}>o</span>
          <span className={styles.logoU}>u</span>
          <span className={styles.logoP}>p</span>
          <span className={styles.logoA}>a</span>
          <span className={styles.logoN}>n</span>
          <span className={styles.logoG}>g</span>
        </div>

        <p className={styles.subtitle}>회원정보를 입력해주세요</p>

        {/* 입력 필드 */}
        <div className={styles.inputGroup}>
          <div className={styles.inputWrap}>
            <span className={styles.icon}>✉</span>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleFormChange}
              placeholder="아이디(이메일)"
              required
            />
          </div>
          <div className={styles.inputWrap}>
            <span className={styles.icon}>🔒</span>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleFormChange}
              placeholder="비밀번호"
              required
            />
          </div>
          <div className={styles.inputWrap}>
            <span className={styles.icon}>🔒</span>
            <input
              type="password"
              name="passwordConfirm"
              value={form.passwordConfirm}
              onChange={handleFormChange}
              placeholder="비밀번호 확인"
              required
            />
          </div>
          <div className={styles.inputWrap}>
            <span className={styles.icon}>👤</span>
            <input
              type="text"
              name="username"
              value={form.username}
              onChange={handleFormChange}
              placeholder="이름"
              required
            />
          </div>
        </div>

        {/* 전체 동의 */}
        <div className={styles.agreeAll}>
          <label className={styles.agreeAllLabel}>
            <input type="checkbox" checked={agreeAll} onChange={handleAgreeAll} />
            <span>모두 확인하였으며 동의합니다.</span>
          </label>
          <p className={styles.agreeAllDesc}>
            전체 동의에는 필수 및 선택 정보에 대한 동의가 포함되어 있으며, 개별적으로 동의를 선택 하실 수 있습니다.
            선택 항목에 대한 동의를 거부하시는 경우에도 서비스 이용이 가능합니다.
          </p>
        </div>

        {/* 개별 약관 */}
        <div className={styles.termsList}>
          {TERMS.map((term) => (
            <label
              key={term.id}
              className={`${styles.termItem} ${term.indent ? styles.termIndent : ''}`}
            >
              <input
                type="checkbox"
                checked={agreed[term.id]}
                onChange={(e) => handleAgreeTerm(term.id, e.target.checked)}
              />
              <span className={styles.termLabel}>{term.label}</span>
              {term.hasArrow && <span className={styles.arrow}>›</span>}
            </label>
          ))}
        </div>

        <p className={styles.privacyLink}>개인정보 수집 및 이용 안내를 확인해주세요.</p>

        {error && <p className={styles.error}>{error}</p>}

        <button type="submit" className={styles.submitBtn} disabled={loading}>
          {loading ? '처리 중...' : '동의하고 가입하기'}
        </button>

      </form>
    </div>
  );
}

export default Signup;
