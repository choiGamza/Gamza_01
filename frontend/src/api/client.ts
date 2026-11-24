import axios, { AxiosError } from 'axios';

/**
 * Spring Boot 세션 쿠키(JSESSIONID)를 자동 포함해 통신하는 공통 Axios 클라이언트
 * - Vite dev 서버의 proxy 설정으로 /api, /login/, /notice/ 요청이 localhost:8080으로 전달됩니다.
 */
export const apiClient = axios.create({
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

/** 백엔드 에러 응답에서 사용자에게 보여줄 메시지를 추출합니다. */
export function extractErrorMessage(err: unknown, fallback = '요청 처리 중 오류가 발생했습니다.'): string {
  if (err instanceof AxiosError && err.response?.data) {
    const data = err.response.data as { message?: string } | string;
    if (typeof data === 'string' && data.trim()) {
      return data;
    }
    if (typeof data === 'object' && data.message) {
      return data.message;
    }
  }
  return fallback;
}
