# 📖 Examples & Templates

**실제 사용 예제와 템플릿 모음**

---

## 📋 목차

1. [🎨 UI 컴포넌트 예제](#-ui-컴포넌트-예제)
2. [📊 대시보드 컴포넌트](#-대시보드-컴포넌트)
3. [📱 모바일 친화적 컴포넌트](#-모바일-친화적-컴포넌트)
4. [🎯 비즈니스 로직 컴포넌트](#-비즈니스-로직-컴포넌트)
5. [🔧 템플릿 모음](#-템플릿-모음)
6. [💡 AI Studio 프롬프트 예제](#-ai-studio-프롬프트-예제)

---

## 🎨 UI 컴포넌트 예제

### 🛒 **전자상거래 상품 카드**

#### Google AI Studio 프롬프트:
```
"React TypeScript로 이커머스 상품 카드를 만들어줘. 
- 상품 이미지, 제목, 가격, 할인율, 평점, 장바구니 버튼 포함
- 호버 효과와 반응형 디자인 적용
- props: { id, title, price, originalPrice, rating, image, onAddToCart }"
```

#### AI Studio 생성 코드:
```javascript
const ProductCard = ({ 
  id, 
  title, 
  price, 
  originalPrice, 
  rating, 
  image, 
  onAddToCart 
}) => {
  const discount = Math.round((1 - price / originalPrice) * 100);
  
  return (
    <div style={{
      border: '1px solid #e0e0e0',
      borderRadius: '12px',
      overflow: 'hidden',
      backgroundColor: 'white',
      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
      transition: 'transform 0.2s, box-shadow 0.2s',
      cursor: 'pointer'
    }}
    onMouseEnter={(e) => {
      e.target.style.transform = 'translateY(-4px)';
      e.target.style.boxShadow = '0 8px 20px rgba(0, 0, 0, 0.15)';
    }}
    onMouseLeave={(e) => {
      e.target.style.transform = 'translateY(0)';
      e.target.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.1)';
    }}>
      
      <div style={{ position: 'relative' }}>
        <img 
          src={image} 
          alt={title}
          style={{ 
            width: '100%', 
            height: '240px', 
            objectFit: 'cover' 
          }} 
        />
        {discount > 0 && (
          <div style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            backgroundColor: '#ff4444',
            color: 'white',
            padding: '4px 8px',
            borderRadius: '16px',
            fontSize: '12px',
            fontWeight: 'bold'
          }}>
            -{discount}%
          </div>
        )}
      </div>

      <div style={{ padding: '16px' }}>
        <h3 style={{
          fontSize: '16px',
          fontWeight: '600',
          color: '#333',
          margin: '0 0 8px 0',
          lineHeight: '1.4'
        }}>
          {title}
        </h3>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <div style={{ display: 'flex', color: '#ffc107' }}>
            {[...Array(5)].map((_, i) => (
              <span key={i}>{i < rating ? '★' : '☆'}</span>
            ))}
          </div>
          <span style={{ fontSize: '14px', color: '#666' }}>({rating})</span>
        </div>

        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '8px', 
          marginBottom: '16px' 
        }}>
          <span style={{ 
            fontSize: '20px', 
            fontWeight: 'bold', 
            color: '#2196f3' 
          }}>
            ${price}
          </span>
          {originalPrice !== price && (
            <span style={{ 
              fontSize: '16px', 
              color: '#999', 
              textDecoration: 'line-through' 
            }}>
              ${originalPrice}
            </span>
          )}
        </div>

        <button 
          onClick={() => onAddToCart(id)}
          style={{
            width: '100%',
            padding: '12px',
            backgroundColor: '#2196f3',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            transition: 'background-color 0.2s'
          }}
          onMouseEnter={(e) => e.target.style.backgroundColor = '#1976d2'}
          onMouseLeave={(e) => e.target.style.backgroundColor = '#2196f3'}
        >
          장바구니에 추가
        </button>
      </div>
    </div>
  );
};

export default ProductCard;
```

#### 사용법:
```bash
# 1. Sandbox에 저장
mkdir ai-modules-sandbox/product-card
cat > ai-modules-sandbox/product-card/index.tsx << 'EOF'
[위의 AI 생성 코드]
EOF

# 2. 마이그레이션
npm run migrate product-card

# 3. 사용
import ProductCard from '@modules/product-card';

<ProductCard 
  id="1"
  title="무선 블루투스 헤드폰"
  price={79.99}
  originalPrice={99.99}
  rating={4}
  image="/images/headphone.jpg"
  onAddToCart={(id) => console.log('Added:', id)}
/>
```

---

### 📊 통계 대시보드 위젯

#### AI Studio 프롬프트:
```
"React로 통계 대시보드 위젯을 만들어줘. 
- 제목, 현재 값, 전월 대비 증감률, 간단한 차트
- 증가는 녹색, 감소는 빨간색으로 표시
- props: { title, value, previousValue, data, unit }"
```

#### 마이그레이션 후 결과:
```typescript
import React from 'react';
import { UiCard } from '@packages/ui-kit';

interface StatsWidgetProps {
  title: string;
  value: number;
  previousValue: number;
  data: number[];
  unit: string;
}

const StatsWidget: React.FC<StatsWidgetProps> = ({ 
  title, 
  value, 
  previousValue, 
  data, 
  unit 
}) => {
  const change = ((value - previousValue) / previousValue) * 100;
  const isPositive = change > 0;

  return (
    <UiCard variant="elevated">
      <div className="p-[var(--spacing-lg)]">
        <h3 className="text-[var(--font-size-lg)] font-semibold text-[var(--color-text-muted)] mb-[var(--spacing-sm)]">
          {title}
        </h3>
        
        <div className="flex items-end justify-between mb-[var(--spacing-md)]">
          <div>
            <div className="text-3xl font-bold text-[var(--color-text)]">
              {value.toLocaleString()}{unit}
            </div>
            <div className={`flex items-center text-sm ${
              isPositive ? 'text-[var(--color-success)]' : 'text-[var(--color-error)]'
            }`}>
              <span className="mr-1">
                {isPositive ? '↗' : '↘'}
              </span>
              {Math.abs(change).toFixed(1)}% 전월 대비
            </div>
          </div>
          
          {/* 간단한 차트 */}
          <div className="flex items-end space-x-1 h-16">
            {data.slice(-7).map((point, index) => {
              const height = (point / Math.max(...data)) * 100;
              return (
                <div
                  key={index}
                  className={`w-2 rounded-t ${
                    isPositive ? 'bg-[var(--color-success)]' : 'bg-[var(--color-error)]'
                  }`}
                  style={{ height: `${height}%` }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </UiCard>
  );
};

export default StatsWidget;
```

---

## 📱 모바일 친화적 컴포넌트

### 📋 **모바일 메뉴**

#### AI Studio 프롬프트:
```
"React로 모바일용 햄버거 메뉴를 만들어줘.
- 햄버거 아이콘 클릭으로 사이드 메뉴 열림
- 오버레이와 슬라이드 애니메이션
- 메뉴 항목들과 닫기 버튼
- props: { menuItems, onMenuClick }"
```

#### 변환된 결과 예제:
```typescript
import React, { useState } from 'react';

interface MenuItem {
  id: string;
  label: string;
  icon?: string;
  href?: string;
}

interface MobileMenuProps {
  menuItems: MenuItem[];
  onMenuClick: (item: MenuItem) => void;
}

const MobileMenu: React.FC<MobileMenuProps> = ({ menuItems, onMenuClick }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* 햄버거 버튼 */}
      <button
        className="fixed top-4 left-4 z-50 p-2 bg-[var(--color-primary)] text-white rounded-lg shadow-lg"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="w-6 h-6 flex flex-col justify-center">
          <span className={`h-0.5 bg-white transition-all ${isOpen ? 'rotate-45 translate-y-1.5' : 'mb-1'}`} />
          <span className={`h-0.5 bg-white transition-all ${isOpen ? 'opacity-0' : 'mb-1'}`} />
          <span className={`h-0.5 bg-white transition-all ${isOpen ? '-rotate-45 -translate-y-1.5' : ''}`} />
        </div>
      </button>

      {/* 오버레이 */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* 사이드 메뉴 */}
      <div className={`
        fixed top-0 left-0 h-full w-64 bg-[var(--color-surface)] z-50
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-[var(--spacing-lg)] border-b border-gray-200">
          <h2 className="text-xl font-bold text-[var(--color-text)]">메뉴</h2>
        </div>
        
        <nav className="p-[var(--spacing-md)]">
          {menuItems.map((item) => (
            <button
              key={item.id}
              className="w-full text-left p-[var(--spacing-md)] rounded-lg hover:bg-[var(--color-primary)] hover:bg-opacity-10 transition-colors"
              onClick={() => {
                onMenuClick(item);
                setIsOpen(false);
              }}
            >
              <span className="flex items-center">
                {item.icon && <span className="mr-3">{item.icon}</span>}
                {item.label}
              </span>
            </button>
          ))}
        </nav>
      </div>
    </>
  );
};

export default MobileMenu;
```

---

## 🎯 비즈니스 로직 컴포넌트

### 💳 **결제 폼**

#### AI Studio 프롬프트:
```
"React로 신용카드 결제 폼을 만들어줘.
- 카드 번호, 유효기간, CVC, 카드소유자명 입력
- 실시간 유효성 검사와 에러 메시지
- 카드 브랜드 자동 감지 (Visa, MasterCard 등)
- props: { onSubmit, loading }"
```

#### 변환된 결과:
```typescript
import React, { useState } from 'react';
import { UiInput, UiButton, UiCard } from '@packages/ui-kit';

interface PaymentFormProps {
  onSubmit: (data: PaymentData) => void;
  loading?: boolean;
}

interface PaymentData {
  cardNumber: string;
  expiryMonth: string;
  expiryYear: string;
  cvc: string;
  cardholderName: string;
}

const PaymentForm: React.FC<PaymentFormProps> = ({ onSubmit, loading = false }) => {
  const [formData, setFormData] = useState<PaymentData>({
    cardNumber: '',
    expiryMonth: '',
    expiryYear: '',
    cvc: '',
    cardholderName: ''
  });

  const [errors, setErrors] = useState<Partial<PaymentData>>({});

  const detectCardBrand = (number: string) => {
    if (number.match(/^4/)) return '💳 Visa';
    if (number.match(/^5[1-5]/)) return '💳 MasterCard';
    if (number.match(/^3[47]/)) return '💳 American Express';
    return '💳';
  };

  const validateCard = (number: string) => {
    const cleaned = number.replace(/\s/g, '');
    return cleaned.length >= 13 && cleaned.length <= 19 && /^\d+$/.test(cleaned);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const newErrors: Partial<PaymentData> = {};
    
    if (!validateCard(formData.cardNumber)) {
      newErrors.cardNumber = '유효한 카드 번호를 입력하세요';
    }
    
    if (!formData.expiryMonth || !formData.expiryYear) {
      newErrors.expiryMonth = '유효기간을 입력하세요';
    }
    
    if (formData.cvc.length < 3) {
      newErrors.cvc = '유효한 CVC를 입력하세요';
    }
    
    if (!formData.cardholderName.trim()) {
      newErrors.cardholderName = '카드소유자명을 입력하세요';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      onSubmit(formData);
    }
  };

  return (
    <UiCard variant="bordered">
      <form onSubmit={handleSubmit} className="space-y-[var(--spacing-lg)]">
        <div className="flex items-center space-x-2 mb-[var(--spacing-md)]">
          <span className="text-2xl">{detectCardBrand(formData.cardNumber)}</span>
          <h2 className="text-xl font-semibold">결제 정보</h2>
        </div>

        <UiInput
          type="text"
          placeholder="1234 5678 9012 3456"
          value={formData.cardNumber}
          onChange={(e) => {
            const value = e.target.value.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim();
            setFormData({ ...formData, cardNumber: value });
            if (errors.cardNumber) setErrors({ ...errors, cardNumber: '' });
          }}
          error={errors.cardNumber}
          disabled={loading}
        />

        <div className="grid grid-cols-3 gap-[var(--spacing-md)]">
          <UiInput
            type="text"
            placeholder="MM"
            value={formData.expiryMonth}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, '').slice(0, 2);
              setFormData({ ...formData, expiryMonth: value });
            }}
            error={errors.expiryMonth}
            disabled={loading}
          />
          
          <UiInput
            type="text"
            placeholder="YY"
            value={formData.expiryYear}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, '').slice(0, 2);
              setFormData({ ...formData, expiryYear: value });
            }}
            disabled={loading}
          />
          
          <UiInput
            type="text"
            placeholder="CVC"
            value={formData.cvc}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, '').slice(0, 4);
              setFormData({ ...formData, cvc: value });
              if (errors.cvc) setErrors({ ...errors, cvc: '' });
            }}
            error={errors.cvc}
            disabled={loading}
          />
        </div>

        <UiInput
          type="text"
          placeholder="카드소유자명"
          value={formData.cardholderName}
          onChange={(e) => {
            setFormData({ ...formData, cardholderName: e.target.value });
            if (errors.cardholderName) setErrors({ ...errors, cardholderName: '' });
          }}
          error={errors.cardholderName}
          disabled={loading}
        />

        <UiButton
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          disabled={loading}
        >
          {loading ? '처리 중...' : '결제하기'}
        </UiButton>
      </form>
    </UiCard>
  );
};

export default PaymentForm;
```

---

## 🔧 템플릿 모음

### 📝 **기본 컴포넌트 템플릿**

```typescript
// ai-modules-sandbox/_templates/basic-component.tsx
import React from 'react';

interface MyComponentProps {
  // Props 타입 정의
  title: string;
  children?: React.ReactNode;
}

const MyComponent: React.FC<MyComponentProps> = ({ 
  title, 
  children 
}) => {
  return (
    <div className="p-[var(--spacing-lg)]">
      <h2 className="text-[var(--font-size-xl)] font-bold text-[var(--color-text)] mb-[var(--spacing-md)]">
        {title}
      </h2>
      {children}
    </div>
  );
};

export default MyComponent;
```

### 📊 **데이터 표시 템플릿**

```typescript
// ai-modules-sandbox/_templates/data-display.tsx
import React from 'react';
import { UiCard } from '@packages/ui-kit';

interface DataItem {
  id: string;
  label: string;
  value: string | number;
}

interface DataDisplayProps {
  title: string;
  data: DataItem[];
  loading?: boolean;
}

const DataDisplay: React.FC<DataDisplayProps> = ({ 
  title, 
  data, 
  loading = false 
}) => {
  if (loading) {
    return (
      <UiCard>
        <div className="animate-pulse p-[var(--spacing-lg)]">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-4 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </UiCard>
    );
  }

  return (
    <UiCard variant="bordered">
      <div className="p-[var(--spacing-lg)]">
        <h3 className="text-lg font-semibold mb-[var(--spacing-md)]">{title}</h3>
        <div className="space-y-2">
          {data.map((item) => (
            <div key={item.id} className="flex justify-between items-center">
              <span className="text-[var(--color-text-muted)]">{item.label}</span>
              <span className="font-medium">{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    </UiCard>
  );
};

export default DataDisplay;
```

### 📱 **폼 템플릿**

```typescript
// ai-modules-sandbox/_templates/form-component.tsx
import React, { useState } from 'react';
import { UiInput, UiButton, UiCard } from '@packages/ui-kit';

interface FormData {
  [key: string]: string;
}

interface FormField {
  name: string;
  label: string;
  type: 'text' | 'email' | 'password' | 'number';
  required?: boolean;
  placeholder?: string;
}

interface FormComponentProps {
  title: string;
  fields: FormField[];
  onSubmit: (data: FormData) => void;
  loading?: boolean;
}

const FormComponent: React.FC<FormComponentProps> = ({
  title,
  fields,
  onSubmit,
  loading = false
}) => {
  const [formData, setFormData] = useState<FormData>({});
  const [errors, setErrors] = useState<FormData>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const newErrors: FormData = {};
    
    fields.forEach((field) => {
      if (field.required && !formData[field.name]) {
        newErrors[field.name] = `${field.label}은(는) 필수입니다`;
      }
    });

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      onSubmit(formData);
    }
  };

  return (
    <UiCard variant="bordered">
      <form onSubmit={handleSubmit} className="p-[var(--spacing-lg)] space-y-[var(--spacing-lg)]">
        <h2 className="text-xl font-semibold mb-[var(--spacing-lg)]">{title}</h2>
        
        {fields.map((field) => (
          <UiInput
            key={field.name}
            type={field.type}
            placeholder={field.placeholder || field.label}
            value={formData[field.name] || ''}
            onChange={(e) => {
              setFormData({ ...formData, [field.name]: e.target.value });
              if (errors[field.name]) {
                setErrors({ ...errors, [field.name]: '' });
              }
            }}
            error={errors[field.name]}
            disabled={loading}
          />
        ))}

        <UiButton
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          disabled={loading}
        >
          {loading ? '처리 중...' : '제출'}
        </UiButton>
      </form>
    </UiCard>
  );
};

export default FormComponent;
```

---

## 💡 AI Studio 프롬프트 예제

### 🎨 **UI 컴포넌트용 프롬프트**

#### 기본 형식:
```
"React TypeScript로 [컴포넌트 이름]을 만들어줘.
기능: [구체적인 기능 설명]
Props: { [prop명]: [타입], ... }
스타일: [디자인 요구사항]
상호작용: [이벤트나 상태 관리]"
```

#### 실제 예제들:

**1. 데이터 테이블**
```
"React TypeScript로 데이터 테이블을 만들어줘.
기능: 정렬, 필터링, 페이지네이션
Props: { columns: Array<{key: string, title: string}>, data: Array<any>, onSort: function }
스타일: 깔끔한 표 디자인, 호버 효과
상호작용: 헤더 클릭으로 정렬, 행 클릭 이벤트"
```

**2. 이미지 갤러리**
```
"React TypeScript로 이미지 갤러리를 만들어줘.
기능: 썸네일 그리드, 클릭시 확대보기, 좌우 네비게이션
Props: { images: Array<{src: string, alt: string}>, onImageClick: function }
스타일: 반응형 그리드, 모달 오버레이
상호작용: 썸네일 클릭, 키보드 네비게이션 지원"
```

**3. 검색 자동완성**
```
"React TypeScript로 검색 자동완성을 만들어줘.
기능: 입력시 실시간 검색, 키보드 네비게이션, 하이라이트
Props: { onSearch: function, suggestions: Array<string>, placeholder: string }
스타일: 드롭다운 스타일, 선택된 항목 하이라이트
상호작용: 화살표키로 선택, Enter로 확정, ESC로 닫기"
```

### 📊 **비즈니스 로직용 프롬프트**

**1. 쇼핑카트**
```
"React TypeScript로 쇼핑카트 컴포넌트를 만들어줘.
기능: 상품 추가/제거, 수량 변경, 총액 계산, 쿠폰 적용
Props: { items: CartItem[], onUpdateQuantity, onRemoveItem, onApplyCoupon }
스타일: 리스트 형태, 각 항목마다 이미지와 정보 표시
상호작용: 수량 조절 버튼, 삭제 버튼, 쿠폰 입력 폼"
```

**2. 예약 시스템**
```
"React TypeScript로 예약 시스템을 만들어줘.
기능: 날짜 선택, 시간 슬롯 선택, 예약자 정보 입력
Props: { availableSlots: TimeSlot[], onBooking: function }
스타일: 캘린더 형태, 선택된 날짜/시간 하이라이트
상호작용: 날짜 클릭, 시간 선택, 폼 입력 및 제출"
```

### 🔧 **프롬프트 최적화 팁**

#### ✅ **좋은 프롬프트**:
- 구체적인 기능 명시
- Props 타입 정의
- 상호작용 세부사항
- 스타일 가이드라인

#### ❌ **피해야 할 프롬프트**:
- "멋진 컴포넌트 만들어줘" (너무 모호)
- 복잡한 비즈니스 로직 한 번에 요청
- 외부 라이브러리 의존적인 요청

---

## 📋 **사용법 체크리스트**

### ✅ **AI Studio 코드 생성 후**
- [ ] Props 인터페이스가 명확히 정의되었는가?
- [ ] export default 문이 있는가?
- [ ] 인라인 스타일이 사용되었는가? (변환 대상)
- [ ] React hooks 규칙을 따르고 있는가?

### ✅ **Sandbox 저장 전**
- [ ] 모듈 이름이 명확한가?
- [ ] index.tsx 파일명이 정확한가?
- [ ] 코드 문법 오류가 없는가?

### ✅ **마이그레이션 후**
- [ ] Contract 검증 통과했는가?
- [ ] UI-Kit 컴포넌트로 변환되었는가?
- [ ] 디자인 토큰이 적용되었는가?
- [ ] 브라우저에서 정상 작동하는가?

---

**🎯 이 예제들을 참고해서 더 나은 AI Studio 코드를 생성하고 효율적으로 통합하세요!**

*마지막 업데이트: 2025-08-31*