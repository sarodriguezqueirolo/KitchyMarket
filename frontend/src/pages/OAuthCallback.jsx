import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function OAuthCallback() {
    const [searchParams] = useSearchParams();
    const { login } = useAuth();

    useEffect(() => {
        const accessToken = searchParams.get('access_token');
        const refreshToken = searchParams.get('refresh_token');
        const email = searchParams.get('email');
        const rol = searchParams.get('rol');

        if (accessToken && email) {
            login(accessToken, { email, rol }, null, refreshToken);
        }
    }, [searchParams, login]);

    return (
        <div className="min-h-[80vh] flex items-center justify-center">
            <div className="text-center">
                <div className="animate-spin h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-400 font-medium">
                    Iniciando sesion con Google...
                </p>
            </div>
        </div>
    );
}

export default OAuthCallback;
