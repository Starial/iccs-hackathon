import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8080/api',
});

// Request Interceptor
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response Interceptor
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Prevent infinite loops on login/public pages
    if (originalRequest.url.includes('/auth/refresh') || originalRequest.url.includes('/login')) {
        return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const uid = localStorage.getItem('uid');
        const refreshToken = localStorage.getItem('refreshToken');

        if (!uid || !refreshToken) throw new Error("No refresh credentials");

        const response = await axios.post('http://localhost:8080/api/auth/refresh', {
          uid,
          refreshToken
        });

        const newAccessToken = response.data.accessToken;
        localStorage.setItem('accessToken', newAccessToken);

        api.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
        originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;

        return api(originalRequest);

      } catch (refreshError) {
        console.error("Session expired:", refreshError);
        localStorage.clear();
        
        // CRITICAL FIX: Do NOT redirect to '/' (Home). 
        // Redirect to '/login' so the user can actually sign in.
        if (window.location.pathname !== '/login') {
            window.location.href = '/login'; 
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;