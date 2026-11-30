import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { toast } from 'react-toastify';

const LoginCallback = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { login } = useAuth();
    const processedRef = useRef(false);

    useEffect(() => {
        if (processedRef.current) return;
        processedRef.current = true;

        const token = searchParams.get('accessToken');
        const refreshToken = searchParams.get('refreshToken');
        const uid = searchParams.get('uid');
        const role = searchParams.get('role');

        if (token && uid) {
            localStorage.setItem('accessToken', token);
            localStorage.setItem('refreshToken', refreshToken);
            localStorage.setItem('uid', uid);
            localStorage.setItem('role', role);
            
            login(uid, role);

            // Sync Location
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    async (position) => {
                        try {
                            // --- FIX: Use correct endpoint ---
                            await api.put('/customer/location', { 
                                latitude: position.coords.latitude, 
                                longitude: position.coords.longitude 
                            });
                        } catch (e) { console.error("Location sync failed"); }
                    }
                );
            }
            toast.success("Login Successful!");
            
            setTimeout(() => {
                if (role === 'SELLER') navigate('/seller/dashboard');
                else if (role === 'ADMIN') navigate('/admin/dashboard');
                else navigate('/');
            }, 500);
        } else {
            navigate('/login');
        }
    }, [searchParams, navigate, login]);

    return (
        <div className="flex justify-center items-center h-screen bg-[#f8f7fa]">
            <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-[#7367F0]"></div>
            <span className="ml-3 font-bold text-[#2f2b3d]">Authenticating...</span>
        </div>
    );
};
export default LoginCallback;