import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProducts, deleteProduct, updateProduct } from '@/api/products';
import styles from './ProductList.module.css';

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
const CATEGORIES = ['상의', '하의', '악세사리'];

const CATEGORY_COLORS = {
  '상의': '#e3f2fd',
  '하의': '#f3e5f5',
  '악세사리': '#fff8e1',
};

function ProductList() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('전체');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 1;

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await getProducts();
      setProducts(res.data);
    } catch {
      // 인증 실패 시 axios interceptor가 /login으로 리디렉트
    } finally {
      setLoading(false);
    }
  };

  const openEdit = (product) => {
    setEditTarget(product);
    setEditForm({
      sku: product.sku,
      name: product.name,
      price: String(product.price),
      category: product.category,
      image: product.image || '',
      description: product.description || '',
    });
    setEditError('');
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditImageUpload = () => {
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
          setEditForm((prev) => ({ ...prev, image: result.info.secure_url }));
        }
      }
    );
    widget.open();
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditError('');
    setEditLoading(true);
    try {
      const payload = {
        sku: editForm.sku,
        name: editForm.name,
        price: Number(editForm.price),
        category: editForm.category,
        image: editForm.image,
        description: editForm.description,
      };
      const res = await updateProduct(editTarget._id, payload);
      setProducts((prev) =>
        prev.map((p) => (p._id === editTarget._id ? res.data : p))
      );
      setEditTarget(null);
    } catch (err) {
      setEditError(err.response?.data?.message || '수정에 실패했습니다.');
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProduct(deleteTarget._id);
      setProducts((prev) => prev.filter((p) => p._id !== deleteTarget._id));
    } finally {
      setDeleteTarget(null);
    }
  };

  const filtered = products.filter((p) => {
    const matchCategory = categoryFilter === '전체' || p.category === categoryFilter;
    const matchSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setCurrentPage(1);
  };
  const handleCategoryChange = (c) => {
    setCategoryFilter(c);
    setCurrentPage(1);
  };

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.logo} onClick={() => navigate('/')}>HAGO</div>
          <span className={styles.badge}>관리자</span>
          <div className={styles.headerRight}>
            <button className={styles.backBtn} onClick={() => navigate('/admin')}>← 대시보드</button>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.inner}>

          {/* 상단 타이틀 + 등록 버튼 */}
          <div className={styles.titleRow}>
            <div>
              <h1 className={styles.title}>상품관리</h1>
              <p className={styles.sub}>총 {filtered.length}개 상품</p>
            </div>
            <button className={styles.createBtn} onClick={() => navigate('/products/new')}>
              + 새 상품 등록
            </button>
          </div>

          {/* 검색 + 필터 */}
          <div className={styles.toolbar}>
            <div className={styles.searchWrap}>
              <svg className={styles.searchIcon} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                className={styles.searchInput}
                placeholder="상품명 또는 SKU 검색"
                value={search}
                onChange={handleSearchChange}
              />
            </div>
            <div className={styles.filters}>
              {['전체', '상의', '하의', '악세사리'].map((c) => (
                <button
                  key={c}
                  className={`${styles.filterBtn} ${categoryFilter === c ? styles.filterBtnActive : ''}`}
                  onClick={() => handleCategoryChange(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* 테이블 */}
          {loading ? (
            <div className={styles.empty}>불러오는 중...</div>
          ) : filtered.length === 0 ? (
            <div className={styles.empty}>등록된 상품이 없습니다.</div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th className={styles.th}>이미지</th>
                    <th className={styles.th}>SKU</th>
                    <th className={styles.th}>상품명</th>
                    <th className={styles.th}>카테고리</th>
                    <th className={styles.th}>가격</th>
                    <th className={styles.th}>등록일</th>
                    <th className={styles.th}>관리</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((product) => (
                    <tr key={product._id} className={styles.tr}>
                      <td className={styles.td}>
                        <div className={styles.thumb}>
                          {product.image
                            ? <img src={product.image} alt={product.name} className={styles.thumbImg} />
                            : <div className={styles.thumbEmpty}>No Image</div>
                          }
                        </div>
                      </td>
                      <td className={styles.td}>
                        <span className={styles.sku}>{product.sku}</span>
                      </td>
                      <td className={styles.td}>
                        <p className={styles.productName}>{product.name}</p>
                        {product.description && (
                          <p className={styles.productDesc}>{product.description}</p>
                        )}
                      </td>
                      <td className={styles.td}>
                        <span
                          className={styles.categoryTag}
                          style={{ background: CATEGORY_COLORS[product.category] }}
                        >
                          {product.category}
                        </span>
                      </td>
                      <td className={styles.td}>
                        <span className={styles.price}>{product.price.toLocaleString()}원</span>
                      </td>
                      <td className={styles.td}>
                        <span className={styles.date}>
                          {new Date(product.createdAt).toLocaleDateString('ko-KR')}
                        </span>
                      </td>
                      <td className={styles.td}>
                        <div className={styles.actions}>
                          <button className={styles.editBtn} onClick={() => openEdit(product)}>
                            수정
                          </button>
                          <button className={styles.deleteBtn} onClick={() => setDeleteTarget(product)}>
                            삭제
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 페이지네이션 */}
          {!loading && filtered.length > 0 && (
            <div className={styles.pagination}>
              <button
                className={styles.pageBtn}
                onClick={() => setCurrentPage(1)}
                disabled={safePage === 1}
              >«</button>
              <button
                className={styles.pageBtn}
                onClick={() => setCurrentPage((p) => p - 1)}
                disabled={safePage === 1}
              >‹</button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  className={`${styles.pageBtn} ${safePage === page ? styles.pageBtnActive : ''}`}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ))}

              <button
                className={styles.pageBtn}
                onClick={() => setCurrentPage((p) => p + 1)}
                disabled={safePage === totalPages}
              >›</button>
              <button
                className={styles.pageBtn}
                onClick={() => setCurrentPage(totalPages)}
                disabled={safePage === totalPages}
              >»</button>

              <span className={styles.pageInfo}>
                {safePage} / {totalPages} 페이지
              </span>
            </div>
          )}
        </div>
      </main>

      {/* 수정 모달 */}
      {editTarget && (
        <div className={styles.overlay} onClick={() => setEditTarget(null)}>
          <div className={styles.editModal} onClick={(e) => e.stopPropagation()}>
            <h2 className={styles.modalTitle}>상품 수정</h2>
            <form onSubmit={handleEditSubmit}>
              <div className={styles.editRow}>
                <div className={styles.editField}>
                  <label className={styles.editLabel}>SKU</label>
                  <input
                    className={styles.editInput}
                    name="sku"
                    value={editForm.sku}
                    onChange={handleEditChange}
                    required
                  />
                </div>
                <div className={styles.editField}>
                  <label className={styles.editLabel}>카테고리</label>
                  <select
                    className={styles.editSelect}
                    name="category"
                    value={editForm.category}
                    onChange={handleEditChange}
                    required
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.editField}>
                <label className={styles.editLabel}>상품명</label>
                <input
                  className={styles.editInput}
                  name="name"
                  value={editForm.name}
                  onChange={handleEditChange}
                  required
                />
              </div>

              <div className={styles.editField}>
                <label className={styles.editLabel}>가격</label>
                <div className={styles.editPriceWrap}>
                  <input
                    className={styles.editInput}
                    name="price"
                    type="number"
                    min="0"
                    value={editForm.price}
                    onChange={handleEditChange}
                    required
                  />
                  <span className={styles.editPriceUnit}>원</span>
                </div>
              </div>

              <div className={styles.editField}>
                <label className={styles.editLabel}>이미지</label>
                {editForm.image ? (
                  <div className={styles.editImagePreview}>
                    <img src={editForm.image} alt="미리보기" className={styles.editPreviewImg} />
                    <button type="button" className={styles.editImageChangeBtn} onClick={handleEditImageUpload}>
                      이미지 변경
                    </button>
                  </div>
                ) : (
                  <button type="button" className={styles.editUploadBtn} onClick={handleEditImageUpload}>
                    이미지 업로드
                  </button>
                )}
              </div>

              <div className={styles.editField}>
                <label className={styles.editLabel}>상품 설명</label>
                <textarea
                  className={styles.editTextarea}
                  name="description"
                  value={editForm.description}
                  onChange={handleEditChange}
                  rows={3}
                />
              </div>

              {editError && <p className={styles.editError}>{editError}</p>}

              <div className={styles.modalActions}>
                <button type="button" className={styles.modalCancelBtn} onClick={() => setEditTarget(null)}>
                  취소
                </button>
                <button type="submit" className={styles.modalSaveBtn} disabled={editLoading}>
                  {editLoading ? '저장 중...' : '저장'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 삭제 확인 모달 */}
      {deleteTarget && (
        <div className={styles.overlay} onClick={() => setDeleteTarget(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2 className={styles.modalTitle}>상품 삭제</h2>
            <p className={styles.modalDesc}>
              <strong>{deleteTarget.name}</strong>을(를) 삭제하시겠습니까?<br />
              이 작업은 되돌릴 수 없습니다.
            </p>
            <div className={styles.modalActions}>
              <button className={styles.modalCancelBtn} onClick={() => setDeleteTarget(null)}>취소</button>
              <button className={styles.modalDeleteBtn} onClick={handleDelete}>삭제</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductList;
