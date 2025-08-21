# Notion API 설정 완벽 가이드

## 1. Notion Integration 생성

1. **https://www.notion.so/my-integrations** 접속
2. "New integration" 클릭
3. 설정:
   - Name: "Content Engine Pro" (아무 이름)
   - Associated workspace: 본인 워크스페이스 선택
   - Capabilities: 모두 체크
     - ✅ Read content
     - ✅ Update content  
     - ✅ Insert content
4. "Submit" 클릭
5. **Internal Integration Token** 복사 (secret_로 시작)

## 2. Database 공유 (중요!)

1. Notion에서 데이터베이스 페이지 열기
2. 우측 상단 "Share" 버튼 클릭
3. "Invite" 입력란에 Integration 이름 입력 (예: "Content Engine Pro")
4. Integration 선택 후 "Invite" 클릭
5. 권한이 "Can edit"로 설정되어 있는지 확인

## 3. Database 스키마 확인

Database에 다음 속성(Properties)이 있어야 합니다:

### 필수 속성들:
- **Name** (Title) - 제목
- **Description** (Text) - 설명
- **PromptText** (Text) - 프롬프트 내용
- **Category** (Select) - 카테고리
  - 옵션: BLOG, EMAIL, SOCIAL, VIDEO, PRODUCT

### 속성 추가 방법:
1. Database에서 "+" 버튼 클릭
2. Property type 선택:
   - Name → Title
   - Description → Text
   - PromptText → Text
   - Category → Select (옵션 추가)

## 4. Content Engine Pro 설정

Settings > System Settings에서:
- **Prompts Notion API Key**: `secret_xxx...` (Integration Token)
- **Prompts Notion Database ID**: `25444b48ad1780488317e3507d700e07`

## 5. 테스트

브라우저 콘솔(F12)에서:

```javascript
// 빠른 테스트
(async () => {
    const host = window.location.hostname;
    const config = JSON.parse(localStorage.getItem('systemConfig') || '{}');
    
    if (!config.promptsNotionApiKey || !config.promptsNotionDatabaseId) {
        console.error('❌ Notion 설정이 없습니다. Settings > System Settings에서 설정하세요.');
        return;
    }
    
    console.log('Testing with:');
    console.log('DB ID:', config.promptsNotionDatabaseId);
    console.log('API Key:', config.promptsNotionApiKey.substring(0, 10) + '...');
    
    const response = await fetch(`http://${host}:3001/api/notion/databases/${config.promptsNotionDatabaseId}/query`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({apiKey: config.promptsNotionApiKey})
    });
    
    const data = await response.json();
    
    if (response.ok) {
        console.log('✅ SUCCESS! Results:', data.results?.length || 0);
    } else {
        console.error('❌ Error:', data);
        if (data.error?.includes('not found')) {
            console.error('→ Database가 Integration과 공유되지 않았습니다!');
        } else if (data.error?.includes('unauthorized')) {
            console.error('→ API Key가 잘못되었습니다!');
        }
    }
})();
```

## 일반적인 오류 및 해결법

### "Object not found" 오류
- **원인**: Database가 Integration과 공유되지 않음
- **해결**: Database Share에서 Integration 추가

### "Unauthorized" 오류
- **원인**: 잘못된 API Key
- **해결**: Integration Token 다시 복사

### "Invalid request" 오류
- **원인**: Database 스키마 불일치
- **해결**: 위의 필수 속성들 추가

### "Failed to fetch" 오류
- **원인**: 프록시 서버 미실행
- **해결**: `npm run server` 실행

## 무료 계정 제한사항

Notion 무료 계정에서도 API는 **완전히 사용 가능**합니다!

제한사항:
- API 요청 속도: 초당 3개 요청
- 동시 요청: 최대 3개
- 하지만 일반 사용에는 전혀 문제없음!

## 확인 체크리스트

- [ ] Integration 생성 완료
- [ ] Integration Token 복사
- [ ] Database와 Integration 공유
- [ ] Database 속성 확인
- [ ] Settings에 API Key 입력
- [ ] Settings에 Database ID 입력 (`25444b48ad1780488317e3507d700e07`)
- [ ] 프록시 서버 실행 중 (`npm run server`)
- [ ] 테스트 성공