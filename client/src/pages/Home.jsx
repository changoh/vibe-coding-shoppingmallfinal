import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProducts } from '@/api/products';
import Navbar from '@/components/Navbar';
import styles from './Home.module.css';

const CATEGORY_BG = { '상의': '#d6cec4', '하의': '#c9bfb0', '악세사리': '#e8e0d5' };

function ProductCard({ product }) {
  const navigate = useNavigate();
  return (
    <div className={styles.card} onClick={() => navigate(`/products/${product._id}`)}>
      <div className={styles.cardImage} style={{
        background: product.image ? 'none' : (CATEGORY_BG[product.category] || '#e0e0e0'),
        backgroundImage: product.image ? `url(${product.image})` : 'none',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }} />
      <div className={styles.cardInfo}>
        <p className={styles.cardBrand}>{product.category}</p>
        <p className={styles.cardName}>{product.name}</p>
        <div className={styles.cardPriceRow}>
          <span className={styles.cardPrice}>{product.price.toLocaleString()}원</span>
        </div>
      </div>
    </div>
  );
}

function ProductSection({ title, products }) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>{title}</h2>
      </div>
      <div className={styles.productGrid}>
        {products.map((p) => (
          <ProductCard key={p._id} product={p} />
        ))}
      </div>
    </section>
  );
}

function Home() {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState('전체');
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  useEffect(() => {
    getProducts()
      .then((res) => setProducts(res.data))
      .catch(() => {})
      .finally(() => setLoadingProducts(false));
  }, []);

  return (
    <div className={styles.root}>

      <Navbar />

      {/* Category navigation */}
      <nav className={styles.categoryNav}>
        <div className={styles.categoryInner}>
          {['전체', '상의', '하의', '악세사리'].map((c) => (
            <button
              key={c}
              className={`${styles.categoryBtn} ${activeCategory === c ? styles.categoryBtnActive : ''}`}
              onClick={() => setActiveCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </nav>

      {/* Hero banner */}
      <div className={styles.hero}>
        <div className={styles.heroLeft}>
          <p className={styles.heroSub}>NEW SEASON</p>
          <h1 className={styles.heroTitle}>BRAND</h1>
          <button className={styles.heroBtn}>지금 쇼핑하기</button>
        </div>
        <div className={styles.heroImages}>
          <div className={styles.heroImg} style={{ background: '#d6cec4' }} />
          <div className={styles.heroImg} style={{ background: '#1a1a1a' }} />
          <div className={styles.heroImg} style={{ background: '#c4bdb5' }} />
        </div>
      </div>

      {/* Product sections */}
      <main className={styles.main}>
        {loadingProducts ? (
          <div className={styles.loadingMsg}>상품을 불러오는 중...</div>
        ) : (() => {
          const filtered = activeCategory === '전체'
            ? products
            : products.filter((p) => p.category === activeCategory);

          if (filtered.length === 0) {
            return <div className={styles.emptyMsg}>등록된 상품이 없습니다.</div>;
          }

          if (activeCategory !== '전체') {
            return <ProductSection title={`${activeCategory} 전체`} products={filtered} />;
          }

          const grouped = ['상의', '하의', '악세사리'].reduce((acc, cat) => {
            const items = products.filter((p) => p.category === cat);
            if (items.length > 0) acc.push({ title: cat, products: items });
            return acc;
          }, []);

          return grouped.map((section) => (
            <ProductSection key={section.title} title={section.title} products={section.products} />
          ));
        })()}
      </main>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <p className={styles.footerLogo}>HAGO</p>
          <p className={styles.footerText}>© 2024 HAGO Corp. All rights reserved.</p>
          <div className={styles.footerLinks}>
            <button>이용약관</button>
            <button>개인정보처리방침</button>
            <button>고객센터</button>
          </div>
        </div>
      </footer>

    </div>
  );
}

export default Home;
