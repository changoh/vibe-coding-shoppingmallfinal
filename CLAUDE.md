# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**HAGO** — React + Node.js 기반 패션 쇼핑몰 풀스택 프로젝트. `client/` (React + Vite)와 `server/` (Node.js + Express + MongoDB) 분리된 모노레포.

| 영역 | 주요 기술 |
|------|-----------|
| 프론트엔드 | React 19, Vite 8, React Router 7, axios 1 |
| 백엔드 | Node.js, Express 5, Mongoose 9 |
| 인증 | JWT (jsonwebtoken), bcrypt |
| 이미지 업로드 | Cloudinary Upload Widget |

> **Express 5 주의**: 서버는 Express 5를 사용합니다. async 라우트 핸들러에서 발생한 에러가 자동으로 `next(err)`로 전달되므로, Express 4와 달리 별도의 `try/catch + next(err)` 없이도 에러 미들웨어에 도달합니다.

## Commands

### MongoDB (Windows)
```bash
# 관리자 권한 터미널에서 실행
net start MongoDB
```

### Server
```bash
cd server
npm run dev      # nodemon으로 개발 서버 실행 (포트 5000)
npm start        # 프로덕션 실행
```

### Client
```bash
cd client
npm run dev      # Vite 개발 서버 실행 (포트 3000)
npm run build    # 프로덕션 빌드
npm run lint     # ESLint 검사
```

## Environment Variables

**server/.env**
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/mydb
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=7d
PORTONE_API_KEY=your_portone_api_key
PORTONE_API_SECRET=your_portone_api_secret
```

**client/.env**
```
VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
VITE_CLOUDINARY_UPLOAD_PRESET=your_upload_preset
```

## Architecture

### 모듈 시스템
- **Server**: CommonJS (`require` / `module.exports`)
- **Client**: ES Modules (`import` / `export`)

### API 통신 흐름
- 클라이언트는 `src/api/axios.js`의 인스턴스를 사용해 API 호출 (`baseURL: '/api'`, 하드코딩)
- Vite 개발 서버가 `/api` 요청을 `http://localhost:5000`으로 프록시 (`vite.config.js`)
- 서버는 `app.js`에서 모든 라우트를 `/api` 접두사로 마운트
- `app.js`의 CORS origin이 `http://localhost:3000`으로 하드코딩되어 있음

### Server 구조 (MVC)
- `src/server.js` — 진입점: dotenv 로드, DB 연결, 서버 리슨
- `src/app.js` — Express 앱 설정 및 미들웨어, 라우터 마운트
- `src/config/db.js` — Mongoose 연결 로직
- `src/utils/jwt.js` — `signToken()`, `verifyToken()` (auth 미들웨어와 컨트롤러에서 공유)
- `src/routes/` — 라우터 파일 (요청을 컨트롤러로 위임)
- `src/controllers/` — 비즈니스 로직 처리
- `src/models/` — Mongoose 스키마 및 모델

### 데이터 모델
- **User** — `email`, `username`, `password`, `user_type` (`customer`|`admin`). `toJSON` transform으로 `password` 필드 자동 제거. `addresses` 가상 필드로 해당 유저의 Address 목록 접근 가능 (`populate` 필요).
- **Address** — `user` (ObjectId ref), `recipient`, `phone`, `postal_code`, `address1`, `address2`, `label`, `is_default`. User와 1:N 관계.
- **Product** — `sku` (unique), `name`, `price`, `category` (`상의`|`하의`|`악세사리`), `image` (Cloudinary URL), `description`. `timestamps: true`.
- **Cart** — `user` (ObjectId ref, unique → 유저당 1개), `items[]` (`product` ref, `quantity`, `price_snapshot`). `total_price` 가상 필드로 합산 금액 자동 계산. `toJSON: { virtuals: true }` 적용.
- **Order** — `user` (ObjectId ref), `items[]` (`product` ref + `price_snapshot`, `name_snapshot`, `image_snapshot` — 주문 당시 값 보존), `shipping_address` (embedded), `payment_method` (`card`|`bank_transfer`|`kakao_pay`|`naver_pay`), `total_price`, `status` (`pending`→`confirmed`→`shipping`→`delivered`|`cancelled`), `imp_uid`/`merchant_uid` (포트원 결제 식별자). `timestamps: true`.

### Client 구조
- `src/App.jsx` — BrowserRouter + Routes 정의
- `src/pages/` — 페이지 컴포넌트 추가 위치. 각 페이지는 동일한 이름의 `.module.css` CSS Module 파일을 사용
- `src/components/Navbar.jsx` — 전체 페이지 공용 네비게이션 바 (로그인 상태, 장바구니 뱃지)
- `src/api/axios.js` — 공유 axios 인스턴스 (모든 API 호출에 이것을 사용)
  - request interceptor: `localStorage`의 `token`을 `Authorization: Bearer` 헤더에 자동 첨부
  - response interceptor: 401 응답 시 `localStorage`에서 토큰 제거 후 `/login`으로 리디렉트
- `src/api/auth.js` — `login()`, `getMe()` API 함수
- `src/api/products.js` — 상품 CRUD API 함수
- `src/api/cart.js` — 장바구니 API 함수
- `src/api/orders.js` — 주문 API 함수
- `@/` alias가 `src/`로 매핑되어 있음

### cartUpdated 커스텀 이벤트
Navbar의 장바구니 뱃지 카운트를 페이지 간 동기화하는 패턴. 장바구니 상태가 바뀌는 모든 위치에서 `window.dispatchEvent(new Event('cartUpdated'))`를 발행하고, Navbar에서 수신해 카운트를 갱신한다.

- **발행 위치**: ProductDetail (담기), Cart (수량변경·삭제·비우기), Order (주문 완료)
- **수신 위치**: `src/components/Navbar.jsx`

### ProductDetail 장바구니 담기 로직
이미 담긴 상품인 경우 `addItem` API를 호출하지 않고 `/cart`로 바로 이동한다 (중복 수량 증가 방지). 처음 담는 경우에만 `addItem` 후 `cartUpdated` 이벤트를 발행한다. 버튼 텍스트도 이에 따라 `"장바구니 보기"` / `"장바구니 담기"`로 구분된다.

### 페이지 라우팅
| 경로 | 페이지 | 설명 |
|------|--------|------|
| `/` | Home | 메인 쇼핑 페이지 (카테고리 필터, 장바구니 뱃지) |
| `/login` | Login | 로그인 |
| `/signup` | Signup | 회원가입 |
| `/products/:id` | ProductDetail | 상품 상세, 수량 조절, 장바구니 담기 |
| `/products/new` | ProductCreate | 상품 등록 (Cloudinary 이미지 업로드) |
| `/cart` | Cart | 장바구니 (수량 조절, 총 결제금액) |
| `/order` | Order | 주문서 작성 및 포트원 결제 |
| `/orders/:id` | OrderComplete | 주문 완료 확인 |
| `/payment/mobile-result` | PaymentMobileComplete | 포트원 모바일 결제 후 리디렉트 처리 |
| `/admin` | Admin | 관리자 대시보드 (`admin` 권한 전용) |
| `/admin/products` | ProductList | 상품 관리 (검색, 카테고리 필터, 페이지네이션) |

### 인증 / 권한 미들웨어
- `server/src/middleware/auth.js` — `authenticate` 함수. `Authorization: Bearer <token>` 헤더를 검증하고 `req.user`에 디코딩된 페이로드 저장. 보호가 필요한 라우트에 직접 적용 (예: `router.get('/me', authenticate, getMe)`).
- `server/src/middleware/admin.js` — `adminOnly` 함수. `req.user.user_type !== 'admin'`이면 403 반환. `authenticate` 다음에 체인으로 사용.
- 장바구니·주문 라우터는 `router.use(authenticate)`로 전체 보호. 관리자 전용 엔드포인트는 추가로 `adminOnly` 적용.
- **주의**: `/api/users` 엔드포인트는 현재 인증 미들웨어 없이 전체 공개 상태임.

### 현재 API 엔드포인트
- `GET /api` — 헬스체크
- `POST /api/auth/login` — 로그인. 응답으로 JWT 토큰 반환. 클라이언트는 `localStorage`의 `token` 키에 저장
- `GET /api/auth/me` — 현재 로그인 유저 정보 반환 (`authenticate` 미들웨어 필요)
- `GET /api/users` — 전체 유저 목록
- `GET /api/users/:id` — 특정 유저 조회
- `POST /api/users` — 회원가입 (비밀번호는 bcrypt salt 10으로 해시 처리)
- `PATCH /api/users/:id` — 유저 정보 수정 (비밀번호 변경 시 자동 재해시)
- `DELETE /api/users/:id` — 유저 삭제
- `GET /api/products` — 전체 상품 목록
- `GET /api/products/:id` — 특정 상품 조회
- `POST /api/products` — 상품 등록
- `PATCH /api/products/:id` — 상품 수정
- `DELETE /api/products/:id` — 상품 삭제
- `GET /api/cart` — 내 장바구니 조회 (인증 필요)
- `POST /api/cart/items` — 상품 추가 (중복 시 수량 합산) (인증 필요)
- `PATCH /api/cart/items/:productId` — 수량 변경 (인증 필요)
- `DELETE /api/cart/items/:productId` — 특정 상품 제거 (인증 필요)
- `DELETE /api/cart` — 장바구니 전체 비우기 (인증 필요)
- `POST /api/orders` — 주문 생성 (장바구니 → 주문, 장바구니 자동 초기화) (인증 필요)
- `GET /api/orders` — 내 주문 목록 (인증 필요)
- `GET /api/orders/admin` — 전체 주문 목록 (`adminOnly`)
- `GET /api/orders/:id` — 주문 상세 (인증 필요)
- `PATCH /api/orders/:id/cancel` — 주문 취소 (`pending` 상태만 가능) (인증 필요)
- `PATCH /api/orders/:id/status` — 주문 상태 변경 (`adminOnly`)

### 포트원(PortOne) 결제 연동
- 클라이언트에서 포트원 SDK로 결제 후 `imp_uid`, `merchant_uid`를 `POST /api/orders` body에 포함
- 포트원 가맹점 식별코드 `imp81602302`가 `client/src/pages/Order.jsx`에 하드코딩되어 있음
- 서버는 현재 저장만 하며, 서버 사이드 금액 검증은 미구현 (코드 내 TODO 주석 참조)
- 모바일 결제는 `/payment/mobile-result`로 리디렉트되어 처리
- **버그**: `Order.jsx`의 `IMP.request_pay` 호출에서 `merchant_uid`가 `"order_no_0001"`로 하드코딩되어 있어, 위에서 동적 생성한 `merchant_uid`가 무시됨. `pg`, `pay_method`도 선택된 결제수단과 무관하게 하드코딩된 값이 사용됨.

### Cloudinary 이미지 업로드
- `client/index.html`에 Cloudinary Upload Widget 스크립트 로드
- `client/.env`의 `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET` 사용
- 업로드 완료 시 `secure_url`을 form state에 저장

### 미구현 기능 (progress.md 기준)
- `/orders` — 내 주문 목록 페이지
- 주문 취소 기능 (OrderComplete 페이지)
- 관리자 주문 관리 페이지 (`/admin/orders`)
- 배송지(Address) 관리 — 저장된 배송지 불러오기/선택
- 회원가입 후 자동 로그인
- Navbar 검색창 기능 연동

### 새 리소스 추가 패턴
1. `server/src/models/`에 Mongoose 스키마 생성
2. `server/src/controllers/`에 컨트롤러 함수 작성
3. `server/src/routes/`에 라우터 파일 생성하고 컨트롤러 연결
4. `server/src/app.js`에서 `app.use('/api/리소스명', require('./routes/파일명'))`으로 마운트
5. `client/src/api/`에 API 함수 모듈 추가
6. `client/src/pages/`에 대응하는 페이지 컴포넌트 생성
7. `client/src/App.jsx`의 `<Routes>`에 `<Route>` 추가
