import { gapiService } from './gapiService';
import { logService } from './logService';
import { LogLevel } from '../types';

const createEmailMessage = (to: string, from: string, subject: string, code: string): string => {
    const message = [
        `Content-Type: text/html; charset="UTF-8"`,
        `MIME-Version: 1.0`,
        `Content-Transfer-Encoding: 7bit`,
        `to: ${to}`,
        `from: ${from}`,
        `subject: =?UTF-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`, // Encode subject for non-ASCII chars
        '',
        `
        <div style="font-family: Arial, sans-serif; color: #333;">
            <h2 style="color: #0056b3;">Content Engine Pro - 비밀번호 재설정</h2>
            <p>안녕하세요,</p>
            <p>비밀번호 재설정 요청을 받았습니다. 아래 인증 코드를 사용하여 비밀번호를 재설정하세요.</p>
            <p style="font-size: 24px; font-weight: bold; letter-spacing: 4px; color: #0056b3; background-color: #f0f0f0; padding: 10px; border-radius: 5px; text-align: center;">
                ${code}
            </p>
            <p>이 코드는 10분간 유효합니다.</p>
            <p>이 요청을 하지 않으셨다면 이 이메일을 무시해 주세요.</p>
            <hr>
            <p style="font-size: 12px; color: #888;">이 이메일은 자동 발송되었습니다. 회신하지 마세요.</p>
        </div>
        `,
    ].join('\n');

    // Base64 encoding for the Gmail API
    return btoa(unescape(encodeURIComponent(message))).replace(/\+/g, '-').replace(/\//g, '_');
};

export const emailService = {
    sendPasswordResetEmail: async (recipientEmail: string, resetCode: string): Promise<void> => {
        try {
            await gapiService.authenticate();
            const gmail = gapiService.getClient().gmail;
            const authenticatedUser = gapiService.getAuthenticatedUser();

            if (!authenticatedUser) {
                throw new Error("Gmail user is not authenticated.");
            }

            const rawMessage = createEmailMessage(
                recipientEmail,
                authenticatedUser.email,
                'Content Engine Pro 비밀번호 재설정 코드',
                resetCode
            );

            logService.log(LogLevel.INFO, `Sending password reset email to ${recipientEmail}...`);
            await gmail.users.messages.send({
                userId: 'me',
                resource: {
                    raw: rawMessage,
                },
            });
            logService.log(LogLevel.INFO, `Password reset email successfully sent to ${recipientEmail}.`);

        } catch (error) {
            const msg = error instanceof Error ? error.message : JSON.stringify(error);
            logService.log(LogLevel.ERROR, `Failed to send email via Gmail API: ${msg}`);
            throw new Error(`Failed to send email. Ensure Google Account is connected and has permissions. Details: ${msg}`);
        }
    },
};
