import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({ isOpen, onClose }) => {
  const { requestPasswordReset, resetPassword } = useAuth();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [userInputCode, setUserInputCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      // Reset state when modal closes
      setTimeout(() => {
        setStep(1);
        setEmail('');
        setUserInputCode('');
        setNewPassword('');
        setConfirmPassword('');
        setError(null);
        setIsLoading(false);
      }, 300); // Delay to allow for closing animation
    }
  }, [isOpen]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await requestPasswordReset(email);
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword !== confirmPassword) {
      setError('새 비밀번호가 일치하지 않습니다.');
      return;
    }
    if (newPassword.length < 8) {
      setError('비밀번호는 8자 이상이어야 합니다.');
      return;
    }

    setIsLoading(true);
    try {
      await resetPassword(email, userInputCode, newPassword);
      setStep(3); // Success step
      setTimeout(() => {
        onClose();
      }, 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : '비밀번호 재설정에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) {
    return null;
  }

  const renderContent = () => {
    switch (step) {
      case 1:
        return (
          <form onSubmit={handleEmailSubmit} className="space-y-4">
             <p className="text-sm text-center text-gray-400">가입 시 사용한 이메일 주소를 입력하시면, 비밀번호 재설정 코드를 보내드립니다.</p>
            <div>
              <label htmlFor="reset-email" className="block text-sm font-medium text-gray-400 mb-1">가입한 이메일 주소</label>
              <input
                id="reset-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                className="w-full bg-gray-700 border border-gray-600 rounded-md px-4 py-2 text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <button type="submit" disabled={isLoading} className="w-full px-4 py-2 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 disabled:bg-gray-500 transition">
              {isLoading ? '전송 중...' : '인증 코드 받기'}
            </button>
          </form>
        );
      case 2:
        return (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <div className="p-3 bg-gray-700 rounded-lg text-sm text-center">
              <p className="text-gray-300"><strong>{email}</strong>(으)로 전송된 인증 코드를 입력해주세요.</p>
            </div>
            <div>
              <label htmlFor="reset-code" className="block text-sm font-medium text-gray-400 mb-1">인증 코드</label>
              <input
                id="reset-code" type="text" value={userInputCode}
                onChange={(e) => setUserInputCode(e.target.value)}
                className="w-full bg-gray-700 border border-gray-600 rounded-md px-4 py-2" required
              />
            </div>
            <div>
              <label htmlFor="new-password"  className="block text-sm font-medium text-gray-400 mb-1">새 비밀번호</label>
              <input
                id="new-password" type="password" value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-gray-700 border border-gray-600 rounded-md px-4 py-2" required minLength={8}
              />
            </div>
            <div>
              <label htmlFor="confirm-password"  className="block text-sm font-medium text-gray-400 mb-1">새 비밀번호 확인</label>
              <input
                id="confirm-password" type="password" value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-gray-700 border border-gray-600 rounded-md px-4 py-2" required minLength={8}
              />
            </div>
            <button type="submit" disabled={isLoading} className="w-full px-4 py-2 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 disabled:bg-gray-500 transition">
              {isLoading ? '변경 중...' : '비밀번호 재설정'}
            </button>
          </form>
        );
      case 3:
        return (
          <div className="text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center">
              <svg className="w-8 h-8 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-green-400">비밀번호가 성공적으로 변경되었습니다.</p>
            <p className="text-sm text-gray-400">이제 새 비밀번호로 로그인할 수 있습니다. 3초 후 이 창은 자동으로 닫힙니다.</p>
          </div>
        );
      default: return null;
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 border border-gray-700 rounded-xl shadow-2xl w-full max-w-sm"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6">
          <h3 className="text-lg font-bold text-white mb-4 text-center">비밀번호 찾기</h3>
          {error && <p className="text-sm text-red-400 text-center mb-4">{error}</p>}
          {renderContent()}
        </div>
      </div>
    </div>
  );
};