import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import styles from './Login.module.css';

function Login() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api.get('/auth/me')
      .then(() => navigate('/', { replace: true }))
      .catch(() => localStorage.removeItem('token'));
  }, [navigate]);

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [autoLogin, setAutoLogin] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', {
        email: form.email,
        password: form.password,
      });
      localStorage.setItem('token', res.data.token);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || '로그인에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>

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

        {/* 탭 */}
        <div className={styles.tabs}>
          <button type="button" className={`${styles.tab} ${styles.tabActive}`}>이메일 로그인</button>
          <button type="button" className={styles.tab}>휴대폰번호 로그인</button>
          <button type="button" className={styles.tab}>QR코드 로그인</button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* 이메일 */}
          <div className={styles.inputWrap}>
            <span className={styles.inputIcon}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="1.8">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <polyline points="2,4 12,13 22,4" />
              </svg>
            </span>
            <div className={styles.divider} />
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="아이디(이메일)"
              className={styles.input}
              autoComplete="email"
            />
            {form.email && (
              <button
                type="button"
                className={styles.clearBtn}
                onClick={() => setForm((p) => ({ ...p, email: '' }))}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                  <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
              </button>
            )}
          </div>

          {/* 비밀번호 */}
          <div className={styles.inputWrap}>
            <span className={styles.inputIcon}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="1.8">
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </span>
            <div className={styles.divider} />
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="비밀번호"
              className={styles.input}
              autoComplete="current-password"
            />
            <button
              type="button"
              className={styles.clearBtn}
              onClick={() => setShowPassword((p) => !p)}
            >
              {showPassword ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="1.8">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#aaa" strokeWidth="1.8">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>

          {/* 자동 로그인 / 아이디 찾기 */}
          <div className={styles.optionRow}>
            <label className={styles.autoLogin}>
              <input
                type="checkbox"
                checked={autoLogin}
                onChange={(e) => setAutoLogin(e.target.checked)}
              />
              <span>자동 로그인</span>
            </label>
            <button type="button" className={styles.findLink}>아이디·비밀번호 찾기</button>
          </div>

          {error && <p className={styles.error}>{error}</p>}

          {/* 로그인 버튼 */}
          <button type="submit" className={styles.loginBtn} disabled={loading}>
            {loading ? '처리 중...' : '로그인'}
          </button>
        </form>

        {/* 회원가입 버튼 */}
        <button type="button" className={styles.signupBtn} onClick={() => navigate('/signup')}>
          회원가입
        </button>

        {/* 패스키 */}
        <p className={styles.passkeyDesc}>패스키를 쿠팡에 이미 등록했다면</p>
        <button type="button" className={styles.passkeyBtn}>패스키 로그인</button>

        <p className={styles.footer}>©Coupang Corp. All rights reserved.</p>
      </div>
    </div>
  );
}

export default Login;
