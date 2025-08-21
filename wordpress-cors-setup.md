# WordPress CORS 설정 가이드

## 방법 1: .htaccess 파일 수정 (Apache)

WordPress 루트 디렉토리의 `.htaccess` 파일에 추가:

```apache
<IfModule mod_headers.c>
    Header set Access-Control-Allow-Origin "http://192.168.0.202:5173"
    Header set Access-Control-Allow-Methods "GET, POST, OPTIONS, PUT, DELETE"
    Header set Access-Control-Allow-Headers "Content-Type, Authorization"
    Header set Access-Control-Allow-Credentials "true"
</IfModule>
```

## 방법 2: WordPress functions.php 수정

테마의 `functions.php` 파일에 추가:

```php
// CORS 헤더 추가
add_action('init', 'handle_preflight');
function handle_preflight() {
    $origin = get_http_origin();
    
    // 허용할 도메인 목록
    $allowed_origins = [
        'http://192.168.0.202:5173',
        'http://localhost:5173'
    ];
    
    if (in_array($origin, $allowed_origins)) {
        header("Access-Control-Allow-Origin: $origin");
        header("Access-Control-Allow-Methods: POST, GET, OPTIONS, PUT, DELETE");
        header("Access-Control-Allow-Credentials: true");
        header('Access-Control-Allow-Headers: Content-Type, Authorization');
    }
    
    if ('OPTIONS' == $_SERVER['REQUEST_METHOD']) {
        status_header(200);
        exit();
    }
}

// REST API에 CORS 헤더 추가
add_action('rest_api_init', function() {
    remove_filter('rest_pre_serve_request', 'rest_send_cors_headers');
    add_filter('rest_pre_serve_request', function($value) {
        $origin = get_http_origin();
        $allowed_origins = [
            'http://192.168.0.202:5173',
            'http://localhost:5173'
        ];
        
        if (in_array($origin, $allowed_origins)) {
            header("Access-Control-Allow-Origin: $origin");
            header('Access-Control-Allow-Methods: POST, GET, OPTIONS, PUT, DELETE');
            header('Access-Control-Allow-Credentials: true');
            header('Access-Control-Allow-Headers: Content-Type, Authorization');
        }
        return $value;
    });
}, 15);
```

## 방법 3: WordPress 플러그인 사용

1. **JWT Authentication for WP REST API** 플러그인 설치
2. **WP REST API Controller** 플러그인 설치
3. 플러그인 설정에서 CORS 활성화

## Application Password 생성 방법

1. WordPress 관리자로 로그인
2. **사용자** → **프로필** 메뉴로 이동
3. 페이지 하단의 **Application Passwords** 섹션 찾기
4. 애플리케이션 이름 입력 (예: "Content Engine Pro")
5. **새 애플리케이션 비밀번호 추가** 클릭
6. 생성된 비밀번호 복사 (공백 제거 필요)
7. Content Engine의 Settings에서 WordPress 계정 추가 시 사용

## 테스트 방법

터미널에서 다음 명령으로 API 접근 테스트:

```bash
# 기본 인증 테스트
curl -X GET http://192.168.0.202/wordpress/wp-json/wp/v2/posts \
  -H "Authorization: Basic $(echo -n 'username:application-password' | base64)"

# 새 포스트 생성 테스트
curl -X POST http://192.168.0.202/wordpress/wp-json/wp/v2/posts \
  -H "Content-Type: application/json" \
  -H "Authorization: Basic $(echo -n 'username:application-password' | base64)" \
  -d '{
    "title": "Test Post",
    "content": "This is a test post content",
    "status": "publish"
  }'
```

## 문제 해결

### 401 Unauthorized 에러
- Application Password가 올바른지 확인
- 사용자명이 정확한지 확인
- WordPress 5.6 이상 버전인지 확인

### CORS 에러
- 브라우저 개발자 도구의 Network 탭에서 OPTIONS 요청 확인
- Access-Control-Allow-Origin 헤더가 응답에 포함되는지 확인
- WordPress 캐시 플러그인 비활성화 후 테스트

### 404 Not Found
- WordPress 고유주소 설정 확인 (설정 → 고유주소)
- REST API 활성화 여부 확인
- .htaccess 파일 권한 확인

## 보안 고려사항

1. **HTTPS 사용 권장**: 프로덕션 환경에서는 반드시 HTTPS 사용
2. **IP 제한**: 가능하면 특정 IP에서만 API 접근 허용
3. **Rate Limiting**: API 요청 횟수 제한 설정
4. **최소 권한 원칙**: API 사용자에게 필요한 최소한의 권한만 부여