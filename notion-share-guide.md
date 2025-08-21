# 🔗 Notion Database와 Integration 연결하기

## 위치별 상세 가이드

### 📱 Notion 웹/데스크톱 앱에서

#### Step 1: Database 페이지 열기
1. Notion에서 Database 페이지로 이동
2. URL이 `https://www.notion.so/25444b48ad1780488317e3507d700e07` 형태

#### Step 2: Share 버튼 찾기
**위치**: 페이지 우측 상단
```
[Updates] [Favorite ⭐] [••• More] [Share 👤]
                                    ↑ 여기!
```

#### Step 3: Share 메뉴 열기
1. **Share** 버튼 클릭
2. 팝업 창이 열림

#### Step 4: Integration 추가
Share 팝업에서:

```
Share to web
━━━━━━━━━━━━━━━━━━
👤 Invite
[Add people, emails, groups, or integrations]
                                ↑ 여기에 입력!
━━━━━━━━━━━━━━━━━━
```

1. **입력창 클릭**
2. Integration 이름 입력 (예: "Content Engine Pro")
3. 드롭다운에서 Integration 선택
4. **Invite** 버튼 클릭

#### Step 5: 권한 확인
추가된 Integration이 표시됨:
```
🤖 Content Engine Pro
   Can edit ▼
```

---

## 🔍 Integration이 안 보이는 경우

### A. Integration 생성 확인
1. https://www.notion.so/my-integrations 접속
2. Integration이 있는지 확인
3. 없으면 "New integration" 클릭해서 생성

### B. 같은 Workspace인지 확인
- Integration과 Database가 **같은 Workspace**에 있어야 함
- 다른 Workspace면 Integration이 검색되지 않음

### C. Integration 이름 확인
- Integration의 정확한 이름 확인
- 대소문자 구분 없이 검색 가능

---

## 💡 자주 하는 실수

### ❌ 잘못된 방법들:
1. **Page Share가 아닌 Database Share**
   - Database 자체의 Share 버튼 클릭
   - 상위 페이지의 Share가 아님

2. **Email 입력이 아닌 Integration 선택**
   - Integration은 이메일이 아님
   - 드롭다운에서 선택해야 함

3. **Guest가 아닌 Integration**
   - Guest로 초대하는 게 아님
   - Integration으로 추가해야 함

---

## ✅ 올바른 순서 요약

1. **Database 페이지** 열기
2. 우측 상단 **Share** 클릭
3. 입력창에 **Integration 이름** 타이핑
4. 드롭다운에서 **Integration 선택**
5. **Invite** 클릭
6. 권한이 **Can edit**인지 확인

---

## 🆘 그래도 안 되면?

### 테스트 방법:
브라우저 콘솔(F12)에서:
```javascript
// Integration 공유 여부 테스트
fetch('http://192.168.0.202:3001/api/notion/databases/25444b48ad1780488317e3507d700e07/query', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
        apiKey: 'YOUR_API_KEY_HERE'  // secret_로 시작하는 키
    })
}).then(r => r.json()).then(console.log)
```

### 에러별 의미:
- **"object_not_found"** → Integration 공유 안 됨
- **"unauthorized"** → API Key 잘못됨
- **"validation_error"** → Database ID 잘못됨

---

## 📌 Notion UI 버전별 차이

### 구버전 UI:
- Share 버튼이 텍스트로 표시
- "Share" 클릭 → "Add people" 섹션

### 신버전 UI:
- Share 버튼이 사람 아이콘 👤
- 아이콘 클릭 → "Invite" 입력창

### 모바일 앱:
- 우측 상단 ••• → Share → Add people
- Integration 추가는 웹/데스크톱 권장

---

## 🎯 최종 체크

Database 페이지에서 Share 클릭 후:
- [ ] Integration이 목록에 있는가?
- [ ] 권한이 "Can edit"인가?
- [ ] Integration 이름 옆에 🤖 아이콘이 있는가?

모두 Yes면 성공! 👍