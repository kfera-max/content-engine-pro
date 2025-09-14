import React, { useState } from 'react';
import SwaggerUI from 'swagger-ui-react';
import 'swagger-ui-react/swagger-ui.css';

const ApiDocumentation: React.FC = () => {
  const [selectedExample, setSelectedExample] = useState<'curl' | 'javascript' | 'python'>('curl');

  const examples = {
    curl: `# List content items
curl -H "X-API-Key: your_api_key" \\
     "https://content-engine-pro.pages.dev/api/v1/content?limit=10"

# Create content item
curl -X POST \\
     -H "X-API-Key: your_api_key" \\
     -H "Content-Type: application/json" \\
     -d '{
       "title": "My Content",
       "content": "Content body here...",
       "platform": "youtube",
       "status": "draft"
     }' \\
     "https://content-engine-pro.pages.dev/api/v1/content"

# Get specific content item
curl -H "X-API-Key: your_api_key" \\
     "https://content-engine-pro.pages.dev/api/v1/content/{id}"

# Update content item
curl -X PUT \\
     -H "X-API-Key: your_api_key" \\
     -H "Content-Type: application/json" \\
     -d '{
       "title": "Updated Title",
       "status": "published"
     }' \\
     "https://content-engine-pro.pages.dev/api/v1/content/{id}"`,

    javascript: `// Initialize API client
const API_BASE_URL = 'https://content-engine-pro.pages.dev/api/v1';
const API_KEY = 'your_api_key';

const apiClient = {
  async request(endpoint, options = {}) {
    const url = \`\${API_BASE_URL}\${endpoint}\`;
    const config = {
      headers: {
        'X-API-Key': API_KEY,
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    const response = await fetch(url, config);

    if (!response.ok) {
      throw new Error(\`API Error: \${response.status}\`);
    }

    return response.json();
  },

  // List content items
  async getContent(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(\`/content?\${queryString}\`);
  },

  // Create content item
  async createContent(data) {
    return this.request('/content', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Get specific content item
  async getContentById(id) {
    return this.request(\`/content/\${id}\`);
  },

  // Update content item
  async updateContent(id, data) {
    return this.request(\`/content/\${id}\`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // Delete content item
  async deleteContent(id) {
    return this.request(\`/content/\${id}\`, {
      method: 'DELETE',
    });
  },

  // Get analytics
  async getAnalytics(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(\`/analytics?\${queryString}\`);
  },
};

// Usage examples
async function examples() {
  try {
    // List all content
    const content = await apiClient.getContent({
      limit: 10,
      platform: 'youtube'
    });
    console.log('Content:', content);

    // Create new content
    const newContent = await apiClient.createContent({
      title: 'My New Video',
      content: 'Video description here...',
      platform: 'youtube',
      status: 'draft',
      tags: ['tutorial', 'javascript']
    });
    console.log('Created:', newContent);

    // Get analytics
    const analytics = await apiClient.getAnalytics({
      period: '30d',
      platform: 'youtube'
    });
    console.log('Analytics:', analytics);

  } catch (error) {
    console.error('API Error:', error);
  }
}`,

    python: `import requests
import json
from typing import Dict, List, Optional

class ContentEngineAPI:
    def __init__(self, api_key: str, base_url: str = 'https://content-engine-pro.pages.dev/api/v1'):
        self.api_key = api_key
        self.base_url = base_url
        self.session = requests.Session()
        self.session.headers.update({
            'X-API-Key': api_key,
            'Content-Type': 'application/json'
        })

    def _request(self, method: str, endpoint: str, **kwargs) -> Dict:
        """Make API request with error handling."""
        url = f"{self.base_url}{endpoint}"
        response = self.session.request(method, url, **kwargs)

        if response.status_code == 429:
            raise Exception(f"Rate limit exceeded. Try again later.")

        response.raise_for_status()
        return response.json()

    def get_content(self, limit: int = 10, offset: int = 0,
                   platform: Optional[str] = None,
                   status: Optional[str] = None) -> Dict:
        """List content items with optional filters."""
        params = {'limit': limit, 'offset': offset}
        if platform:
            params['platform'] = platform
        if status:
            params['status'] = status

        return self._request('GET', '/content', params=params)

    def create_content(self, title: str, content: str, platform: str,
                      status: str = 'draft', **kwargs) -> Dict:
        """Create a new content item."""
        data = {
            'title': title,
            'content': content,
            'platform': platform,
            'status': status,
            **kwargs
        }
        return self._request('POST', '/content', json=data)

    def get_content_by_id(self, content_id: str) -> Dict:
        """Get a specific content item by ID."""
        return self._request('GET', f'/content/{content_id}')

    def update_content(self, content_id: str, **updates) -> Dict:
        """Update a content item."""
        return self._request('PUT', f'/content/{content_id}', json=updates)

    def delete_content(self, content_id: str) -> Dict:
        """Delete a content item."""
        return self._request('DELETE', f'/content/{content_id}')

    def get_analytics(self, period: str = '30d',
                     platform: Optional[str] = None) -> Dict:
        """Get analytics data."""
        params = {'period': period}
        if platform:
            params['platform'] = platform
        return self._request('GET', '/analytics', params=params)

# Usage examples
def main():
    # Initialize the API client
    api = ContentEngineAPI('your_api_key_here')

    try:
        # List content
        content_list = api.get_content(limit=5, platform='youtube')
        print(f"Found {len(content_list['data'])} content items")

        # Create new content
        new_content = api.create_content(
            title='My Python Tutorial',
            content='Learn Python basics in this comprehensive guide...',
            platform='youtube',
            status='draft',
            tags=['python', 'tutorial', 'programming']
        )
        print(f"Created content with ID: {new_content['data']['id']}")

        # Update content
        updated = api.update_content(
            new_content['data']['id'],
            status='published',
            scheduled_at='2024-01-01T10:00:00Z'
        )
        print(f"Updated content status to: {updated['data']['status']}")

        # Get analytics
        analytics = api.get_analytics(period='7d', platform='youtube')
        print(f"Total engagement: {analytics['totalEngagement']}")

    except requests.exceptions.HTTPError as e:
        print(f"API Error: {e}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == '__main__':
    main()`
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <h1 className="text-3xl font-bold text-gray-900">API Documentation</h1>
            <p className="mt-2 text-gray-600">
              Complete reference for the Content Engine Pro API
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Quick Start Guide */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow p-6 sticky top-8">
              <h2 className="text-lg font-semibold mb-4">Quick Start</h2>

              <div className="space-y-4 text-sm">
                <div>
                  <h3 className="font-medium text-gray-900">1. Get API Key</h3>
                  <p className="text-gray-600">
                    Create an API key in your dashboard settings.
                  </p>
                </div>

                <div>
                  <h3 className="font-medium text-gray-900">2. Authentication</h3>
                  <p className="text-gray-600">
                    Include your API key in the <code className="bg-gray-100 px-1 rounded">X-API-Key</code> header.
                  </p>
                </div>

                <div>
                  <h3 className="font-medium text-gray-900">3. Base URL</h3>
                  <code className="bg-gray-100 px-2 py-1 rounded text-xs block mt-1">
                    https://content-engine-pro.pages.dev/api/v1
                  </code>
                </div>

                <div>
                  <h3 className="font-medium text-gray-900">4. Rate Limits</h3>
                  <p className="text-gray-600">
                    Default: 100 requests per hour per API key.
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <h3 className="font-medium text-gray-900 mb-3">Code Examples</h3>
                <div className="flex space-x-1 mb-3">
                  {Object.keys(examples).map((lang) => (
                    <button
                      key={lang}
                      onClick={() => setSelectedExample(lang as any)}
                      className={`px-3 py-1 text-xs rounded ${
                        selectedExample === lang
                          ? 'bg-primary text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {lang.toUpperCase()}
                    </button>
                  ))}
                </div>

                <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto">
                  <pre className="text-green-400 text-xs">
                    <code>{examples[selectedExample]}</code>
                  </pre>
                </div>
              </div>

              <div className="mt-6">
                <h3 className="font-medium text-gray-900 mb-2">SDKs & Libraries</h3>
                <div className="space-y-2 text-sm">
                  <a href="#" className="block text-primary hover:underline">
                    JavaScript/TypeScript SDK
                  </a>
                  <a href="#" className="block text-primary hover:underline">
                    Python SDK
                  </a>
                  <a href="#" className="block text-primary hover:underline">
                    PHP SDK
                  </a>
                  <a href="#" className="block text-primary hover:underline">
                    Ruby Gem
                  </a>
                </div>
              </div>

              <div className="mt-6">
                <h3 className="font-medium text-gray-900 mb-2">Resources</h3>
                <div className="space-y-2 text-sm">
                  <a href="#" className="block text-primary hover:underline">
                    Postman Collection
                  </a>
                  <a href="#" className="block text-primary hover:underline">
                    OpenAPI Spec
                  </a>
                  <a href="#" className="block text-primary hover:underline">
                    Status Page
                  </a>
                  <a href="#" className="block text-primary hover:underline">
                    Support Forum
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* API Documentation */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow">
              <div className="p-6">
                <h2 className="text-lg font-semibold mb-4">API Reference</h2>
                <SwaggerUI
                  url="/docs/api-spec.json"
                  docExpansion="list"
                  defaultModelExpandDepth={1}
                  defaultModelsExpandDepth={1}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApiDocumentation;