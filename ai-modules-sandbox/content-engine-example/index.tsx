// AI Studio에서 생성된 예시 모듈
import React from 'react';

// AI가 생성한 원본 컴포넌트 (표준화 필요)
const Button = ({ children, onClick }) => (
  <button
    style={{ backgroundColor: "blue", color: "white", padding: "10px" }}
    onClick={onClick}
  >
    {children}
  </button>
);

const ContentGenerator = () => {
  return (
    <div style={{ padding: "20px", backgroundColor: "#f0f0f0" }}>
      <h1 style={{ color: "blue" }}>Content Generator</h1>
      <input
        type="text"
        placeholder="Enter topic"
        style={{ padding: "10px", margin: "10px" }}
      />
      <Button onClick={() => console.log('Generate')}>
        Generate Content
      </Button>
    </div>
  );
};

export default ContentGenerator;