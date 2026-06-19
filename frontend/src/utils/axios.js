import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_BASE_API,
});

// ─── 요청 인터셉터: 모든 요청에 액세스 토큰 자동 첨부 ────────────────────────
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// ─── 응답 인터셉터: 401 시 리프레시 토큰으로 재발급 ─────────────────────────
let isRefreshing = false;
let failedQueue = [];  // 재발급 중 실패한 요청들을 대기열에 저장

const processQueue = (error, token = null) => {
    failedQueue.forEach((prom) => {
        if (error) prom.reject(error);
        else prom.resolve(token);
    });
    failedQueue = [];
};

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
            if (isRefreshing) {
                // 이미 재발급 중이면 대기열에 추가
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject });
                })
                    .then((token) => {
                        originalRequest.headers.Authorization = `Bearer ${token}`;
                        return api(originalRequest);
                    })
                    .catch((err) => Promise.reject(err));
            }

            originalRequest._retry = true;
            isRefreshing = true;

            try {
                const refreshToken = localStorage.getItem('refreshToken');
                const { data } = await axios.post(
                    `${import.meta.env.VITE_BASE_API}/auth/refresh`,
                    { refreshToken }
                );

                const newToken = data.accessToken;
                localStorage.setItem('accessToken', newToken);

                processQueue(null, newToken);
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
                return api(originalRequest);

            } catch (refreshError) {
                // 리프레시 토큰도 만료 → 로그아웃
                processQueue(refreshError, null);
                localStorage.removeItem('accessToken');
                localStorage.removeItem('refreshToken');
                window.location.href = '/login';
                return Promise.reject(refreshError);

            } finally {
                isRefreshing = false;
            }
        }

        return Promise.reject(error);
    }
);

export default api;