# 🔧 Notion Database 속성 추가 가이드

## 오류 원인
```
❌ Description is not a property that exists
❌ PromptText is not a property that exists  
❌ Category is not a property that exists
```

## 해결 방법: Database에 속성 추가

### Step 1: Notion Database 열기
브라우저에서: https://www.notion.so/25444b48ad1780488317e3507d700e07

### Step 2: 속성 추가 위치 찾기
Database 상단 헤더 영역:
```
[Name ▼] [Tags ▼] [Files ▼] [ + ]
                              ↑ 여기 클릭!
```
또는
```
[+ Add a property] 버튼
```

### Step 3: 필수 속성 추가

#### 1️⃣ Description 속성
1. `+` 또는 `Add a property` 클릭
2. 입력:
   - Name: `Description`
   - Type: `Text` 선택 (📝 아이콘)
3. Create/Save

#### 2️⃣ PromptText 속성
1. `+` 또는 `Add a property` 클릭
2. 입력:
   - Name: `PromptText`
   - Type: `Text` 선택 (📝 아이콘)
3. Create/Save

#### 3️⃣ Category 속성
1. `+` 또는 `Add a property` 클릭
2. 입력:
   - Name: `Category`
   - Type: `Select` 선택 (▼ 아이콘)
3. 옵션 추가:
   - Click "Add an option"
   - 추가할 옵션들:
     - `BLOG`
     - `EMAIL`
     - `SOCIAL`
     - `VIDEO`
     - `PRODUCT`
4. Create/Save

### 최종 Database 구조
완료 후 이렇게 보여야 합니다:

| Column | Type | 설명 |
|--------|------|------|
| Name | Title | 기본 제목 (이미 있음) |
| Description | Text | 프롬프트 설명 |
| PromptText | Text | 프롬프트 내용 |
| Category | Select | 카테고리 선택 |

### ⚠️ 주의사항
- **대소문자 정확히**: `Description`, `PromptText`, `Category`
- **타입 정확히**: Text, Text, Select
- **띄어쓰기 없이**: `PromptText` (Prompt Text ❌)

### 확인 방법
속성 추가 후 테스트:
1. http://192.168.0.202:5173/test-notion-en.html 열기
2. "3. Create Test Prompt" 클릭
3. 성공 메시지 확인

### 여전히 안 되면?
Database URL 확인:
- Database ID가 `25444b48ad1780488317e3507d700e07`인지
- Integration과 공유되었는지
- 속성 이름이 정확한지 (대소문자)

## 빠른 테스트
브라우저 콘솔(F12):
```javascript
// Database 구조 확인
fetch('http://192.168.0.202:3001/api/notion/databases/25444b48ad1780488317e3507d700e07/query', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
        apiKey: localStorage.getItem('systemConfig') ? 
               JSON.parse(localStorage.getItem('systemConfig')).promptsNotionApiKey : 
               'YOUR_API_KEY'
    })
}).then(r => r.json()).then(data => {
    if (data.results && data.results[0]) {
        console.log('Database Properties:', Object.keys(data.results[0].properties));
    } else {
        console.log('No data or error:', data);
    }
})
```