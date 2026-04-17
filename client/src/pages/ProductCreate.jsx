import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createProduct } from '@/api/products';
import styles from './ProductCreate.module.css';

const CATEGORIES = ['상의', '하의', '악세사리'];
const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

function ProductCreate() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    sku: '',
    name: '',
    price: '',
    category: '',
    image: '',
    description: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageUpload = () => {
    const widget = window.cloudinary.createUploadWidget(
      {
        cloudName: CLOUD_NAME,
        uploadPreset: UPLOAD_PRESET,
        sources: ['local', 'url', 'camera'],
        multiple: false,
        maxFileSize: 5000000,
        cropping: false,
        language: 'ko',
      },
      (error, result) => {
        if (!error && result?.event === 'success') {
          setForm((prev) => ({ ...prev, image: result.info.secure_url }));
        }
      }
    );
    widget.open();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        sku: form.sku,
        name: form.name,
        price: Number(form.price),
        category: form.category,
        ...(form.image && { image: form.image }),
        ...(form.description && { description: form.description }),
      };
      await createProduct(payload);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || '상품 등록에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.logo} onClick={() => navigate('/')}>HAGO</div>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.container}>
          <div className={styles.titleRow}>
            <button className={styles.backBtn} onClick={() => navigate(-1)}>← 뒤로</button>
            <h1 className={styles.title}>새 상품 등록</h1>
          </div>

          <form className={styles.form} onSubmit={handleSubmit}>

            <div className={styles.row}>
              <div className={styles.field}>
                <label className={styles.label}>SKU <span className={styles.required}>*</span></label>
                <input
                  className={styles.input}
                  name="sku"
                  value={form.sku}
                  onChange={handleChange}
                  placeholder="예) TOP-001"
                  required
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>카테고리 <span className={styles.required}>*</span></label>
                <select
                  className={styles.select}
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                >
                  <option value="">선택하세요</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className={styles.field}>
              <label className={styles.label}>상품명 <span className={styles.required}>*</span></label>
              <input
                className={styles.input}
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="상품 이름을 입력하세요"
                required
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label}>가격 <span className={styles.required}>*</span></label>
              <div className={styles.priceWrapper}>
                <input
                  className={`${styles.input} ${styles.priceInput}`}
                  name="price"
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={handleChange}
                  placeholder="0"
                  required
                />
                <span className={styles.priceUnit}>원</span>
              </div>
              {form.price !== '' && (
                <p className={styles.pricePreview}>
                  {Number(form.price).toLocaleString()}원
                </p>
              )}
            </div>

            <div className={styles.field}>
              <label className={styles.label}>이미지</label>
              {form.image ? (
                <div className={styles.imagePreview}>
                  <img src={form.image} alt="미리보기" className={styles.previewImg} />
                  <button type="button" className={styles.imageChangeBtn} onClick={handleImageUpload}>
                    이미지 변경
                  </button>
                </div>
              ) : (
                <button type="button" className={styles.uploadBtn} onClick={handleImageUpload}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                  이미지 업로드
                </button>
              )}
            </div>

            <div className={styles.field}>
              <label className={styles.label}>상품 설명</label>
              <textarea
                className={styles.textarea}
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="상품에 대한 설명을 입력하세요"
                rows={5}
              />
            </div>

            {error && <p className={styles.error}>{error}</p>}

            <div className={styles.actions}>
              <button type="button" className={styles.cancelBtn} onClick={() => navigate(-1)}>
                취소
              </button>
              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? '등록 중...' : '상품 등록'}
              </button>
            </div>

          </form>
        </div>
      </main>
    </div>
  );
}

export default ProductCreate;
