import axios from 'axios';

/* NOSONAR — localStorage para tokens JWT es trade-off consciente documentado en README.md */

// Base URL comes from the Vite build-time env variable.
// Define VITE_API_URL in .env (e.g. VITE_API_URL=http://localhost:8000).
// Falling back to an empty string makes every request relative to the current origin,
// which is safe and avoids hard-coding a forgeable absolute URL.
const BASE_URL = import.meta.env.VITE_API_URL ?? '';

const api = axios.create({
    baseURL: BASE_URL
})

/**
 * INTERCEPTOR DE PETICIONES
 * Se ejecuta ANTES de que cada petición salga hacia el servidor.
 * Si tenemos un token en localStorage, lo añade a la cabecera Authorization.
 */
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

/**
 * INTERCEPTOR DE RESPUESTAS
 * Se ejecuta CUANDO llega la respuesta del servidor.
 * Si el servidor responde 401, intenta refrescar el token automaticamente.
 */
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
    failedQueue.forEach(({ resolve, reject }) => {
        if (error) {
            reject(error);
        } else {
            resolve(token);
        }
    });
    failedQueue = [];
};

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url?.includes('/auth/refresh')) {
            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject });
                }).then((token) => {
                    originalRequest.headers.Authorization = `Bearer ${token}`;
                    return api(originalRequest);
                });
            }

            originalRequest._retry = true;
            isRefreshing = true;

            const refreshToken = localStorage.getItem('refreshToken');

            if (refreshToken) {
                try {
                    const resp = await api.post('/auth/refresh', { refresh_token: refreshToken });
                    const newAccessToken = resp.data.access_token;
                    const newRefreshToken = resp.data.refresh_token;

                    localStorage.setItem('token', newAccessToken);
                    localStorage.setItem('refreshToken', newRefreshToken);

                    api.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
                    originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

                    processQueue(null, newAccessToken);
                    isRefreshing = false;

                    return api(originalRequest);
                } catch (refreshError) {
                    processQueue(refreshError, null);
                    isRefreshing = false;
                    localStorage.removeItem('token');
                    localStorage.removeItem('refreshToken');
                    localStorage.removeItem('user');
                    if (!globalThis.window.location.pathname.includes('/login')) {
                        globalThis.window.location.href = '/login';
                    }
                    return Promise.reject(refreshError);
                }
            }

            isRefreshing = false;
            // Redirigimos solo si el error es 401 y no estamos ya intentando loguearnos
            if (!globalThis.window.location.pathname.includes('/login')) {
                localStorage.removeItem('token');
                localStorage.removeItem('refreshToken');
                localStorage.removeItem('user');
                globalThis.window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

// SERVICIOS ESPECÍFICOS

const createCrudService = (endpoint) => ({
    listar: (params) => api.get(`/${endpoint}/`, { params }),
    obtener: (id) => api.get(`/${endpoint}/${id}`),
    crear: (data) => api.post(`/${endpoint}/`, data),
    actualizar: (id, data) => api.patch(`/${endpoint}/${id}`, data),
    eliminar: (id) => api.delete(`/${endpoint}/${id}`),
    eliminarFisico: (id) => api.delete(`/${endpoint}/${id}/hard`)
});

export const authService = {
    login: async (email, password) => {
        // OAuth2 espera los datos en formato FormData (no JSON directo)
        const formData = new FormData();
        formData.append('username', email);
        formData.append('password', password);
        return api.post('/auth/login', formData);
    },
    refreshToken: (refreshToken) =>
        api.post('/auth/refresh', { refresh_token: refreshToken }),
    getMe: () => api.get('/auth/me'),
    registro: (email, password, passwordConfirm) =>
        api.post('/auth/registro', {
            email,
            password,
            password_confirm: passwordConfirm
        }),
    verificarEmail: (token) =>
        api.post('/auth/verificar-email', { token }),
    recuperarPassword: (email) =>
        api.post('/auth/recuperar-password', { email }),
    resetPassword: (token, password, passwordConfirm) =>
        api.post('/auth/reset-password', {
            token,
            password,
            password_confirm: passwordConfirm
        }),
}

export const productosService = {
    ...createCrudService('productos'),
    listar: (grupoId = null, managerId = null) => {
        const params = {};
        if (grupoId !== null && grupoId !== '' && grupoId !== undefined) {
            params.grupo_id = grupoId;
        }
        if (managerId !== null && managerId !== '' && managerId !== undefined) {
            params.manager_id = managerId;
        }
        return api.get('/productos/', { params });
    },
    obtenerStockGroups: () => api.get('/stock-grupos/')
}

export const platosService = {
    ...createCrudService('platos'),
    listar: (managerId = null, grupoId = null) => {
        const params = {};
        if (managerId !== null && managerId !== '' && managerId !== undefined) {
            params.manager_id = managerId;
        }
        if (grupoId !== null && grupoId !== '' && grupoId !== undefined) {
            params.grupo_id = grupoId;
        }
        return api.get('/platos/', { params });
    }
}

export const ordenesService = {
    ...createCrudService('ordenes'),
    listar: (status, fechaInicio, fechaFin, managerId = null, grupoId = null) => {
        const params = { status, fecha_inicio: fechaInicio, fecha_fin: fechaFin };
        if (managerId) params.manager_id = managerId;
        if (grupoId) params.grupo_id = grupoId;
        return api.get('/ordenes/', { params });
    },
    pagar: (id) => api.patch(`/ordenes/${id}/pagar`),
    cancelar: (id) => api.patch(`/ordenes/${id}/cancelar`),
    // Use params object instead of string interpolation to prevent request-forgery (S8476)
    reportes: (fechaInicio, fechaFin, managerId = null) => {
        const params = { fecha_inicio: fechaInicio, fecha_fin: fechaFin };
        if (managerId) params.manager_id = managerId;
        return api.get('/ordenes/reportes', { params });
    }
}

export const adminService = {
    listarArbol: () => api.get('/admin/usuarios/arbol'),
    listarPlanes: () => api.get('/admin/usuarios/planes'),
    crearManager: (data) => api.post('/admin/usuarios', data),
    asignarPlan: (userId, planId) => api.patch(`/admin/usuarios/${userId}/plan`, { plan_id: planId }),
    desactivar: (userId) => api.patch(`/admin/usuarios/${userId}/desactivar`),
    activar: (userId) => api.patch(`/admin/usuarios/${userId}/activar`),
    editarManager: (userId, data) => api.patch(`/admin/usuarios/${userId}`, data),
    eliminarManager: (userId) => api.delete(`/admin/usuarios/${userId}`),
}

export const adminCajerosService = {
    resumen: () => api.get('/admin/cajeros/resumen'),
    listarPorManager: (managerId) => api.get(`/admin/cajeros/managers/${managerId}/cajeros`),
    crear: (data) => api.post('/admin/cajeros', data),
    editarCajero: (managerId, cajeroId, data) =>
        api.patch(`/admin/cajeros/managers/${managerId}/cajeros/${cajeroId}`, data),
    eliminarCajero: (managerId, cajeroId) =>
        api.delete(`/admin/cajeros/managers/${managerId}/cajeros/${cajeroId}`),
    eliminarCajeroDirecto: (cajeroId) =>
        api.delete(`/admin/cajeros/cajeros/${cajeroId}`),
}

export const managerService = {
    listarCajeros: () => api.get('/manager/usuarios'),
    getMiPlan: () => api.get('/manager/usuarios/mi-plan'),
    getResumen: () => api.get('/manager/usuarios/resumen'),
    crearCajero: (data) => api.post('/manager/usuarios', data),
    toggleActivo: (id, estaActivo) => api.patch(`/manager/usuarios/${id}`, { esta_activo: estaActivo }),
    editarCajero: (cajeroId, data) =>
        api.patch(`/manager/usuarios/${cajeroId}/editar`, data),
    eliminarCajero: (cajeroId) =>
        api.delete(`/manager/usuarios/${cajeroId}`)
}

export const stockGruposService = {
    listar: (managerId = null) => {
        const params = {};
        if (managerId) params.manager_id = managerId;
        return api.get('/stock-grupos/', { params });
    },
    crear: (data) => api.post('/stock-grupos/', data),
    actualizar: (id, data) => api.patch(`/stock-grupos/${id}`, data),
    eliminar: (id) => api.delete(`/stock-grupos/${id}`)
}

export const managerAlertasService = {
    obtener: () => api.get('/manager/alertas/'),
    actualizar: (data) => api.patch('/manager/alertas/', data)
}

export const rendimientosService = {
    ...createCrudService('rendimientos'),
    eliminar: (id, modo = 'descartar') => api.delete(`/rendimientos/${id}`, { params: { modo } }),
    procesar: (id, cantidadBruta) => api.post(`/rendimientos/${id}/procesar`, { cantidad_bruta: cantidadBruta }),
    consultarImpacto: (id) => api.get(`/rendimientos/${id}/impacto`),
}

export const pagosService = {
    listarPlanes: () => api.get('/planes'),
    checkout: (planId) => api.post(`/checkout/session?plan_id=${planId}`),
    miSuscripcion: () => api.get('/suscripcion/mi-suscripcion'),
    cancelar: () => api.post('/suscripcion/cancelar'),
    cambiarPlan: (planId) => api.post(`/suscripcion/cambiar-plan?plan_id=${planId}`),
    historial: (managerId) => api.get('/pagos/historial', { params: managerId ? { manager_id: managerId } : {} }),
    reenviarFactura: (id) => api.post(`/pagos/${id}/reenviar-factura`),
    listarSuscripciones: () => api.get('/admin/suscripciones'),
    cancelarSuscripcionAdmin: (id) => api.post(`/admin/suscripciones/${id}/cancelar`),
}

export const onboardingService = {
    estado: () => api.get('/onboarding/estado'),
}

export default api