import { Bell, Mail, MessageCircle, Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import AlertModal from '../components/AlertModal'
import { AnimatedCard } from '../components/AnimatedWrapper'
import PremiumSelect from '../components/PremiumSelect'
import { managerAlertasService, stockGruposService } from '../services/api'

function ManagerAlertas() {
    const [config, setConfig] = useState({
        alerta_email: '',
        alerta_email_activo: false,
        alerta_whatsapp: '',
        alerta_whatsapp_key: '',
        alerta_whatsapp_activo: false,
        alerta_grupo_id: null
    })
    const [grupos, setGrupos] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [successMsg, setSuccessMsg] = useState(null)
    const [error, setError] = useState(null)

    useEffect(() => {
        const cargar = async () => {
            try {
                const [resConfig, resGrupos] = await Promise.all([
                    managerAlertasService.obtener(),
                    stockGruposService.listar()
                ])
                const data = resConfig.data
                setConfig({
                    alerta_email: data.alerta_email || '',
                    alerta_email_activo: data.alerta_email_activo,
                    alerta_whatsapp: data.alerta_whatsapp || '',
                    alerta_whatsapp_key: '',
                    alerta_whatsapp_activo: data.alerta_whatsapp_activo,
                    alerta_grupo_id: data.alerta_grupo_id ?? ''
                })
                setGrupos(resGrupos.data || [])
            } catch (e) {
                console.error('Error al cargar config:', e)
                setError('Error al cargar la configuración')
            } finally {
                setLoading(false)
            }
        }
        cargar()
    }, [])

    const handleGuardar = async () => {
        setSaving(true)
        try {
            const payload = {
                ...config,
                alerta_grupo_id: config.alerta_grupo_id === '' ? null : Number(config.alerta_grupo_id),
                alerta_whatsapp_key: config.alerta_whatsapp_key || undefined
            }
            await managerAlertasService.actualizar(payload)
            setSuccessMsg('Configuración guardada correctamente')
        } catch (e) {
            console.error('Error al guardar config:', e)
            setError('Error al guardar la configuración')
        } finally {
            setSaving(false)
        }
    }

    if (loading) return <p className="text-center text-gray-500 mt-8">Cargando...</p>

    return (
        <div className="max-w-2xl mx-auto space-y-8">
            <div>
                <h1 className="text-4xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-3">
                    <Bell className="text-blue-600" size={36} />
                    Alertas de Stock
                </h1>
                <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium">
                    Configura cómo y cuándo recibir notificaciones de stock bajo
                </p>
            </div>

            {/* Email */}
            <AnimatedCard className="bg-white dark:bg-gray-800 p-8 rounded-4xl shadow-sm border border-gray-100 dark:border-gray-700 space-y-6">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl">
                        <Mail className="text-blue-600" size={22} />
                    </div>
                    <h2 className="text-lg font-black text-gray-900 dark:text-gray-100">Notificaciones por Email</h2>
                    <label className="ml-auto flex items-center gap-2 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={config.alerta_email_activo}
                            onChange={(e) => setConfig({ ...config, alerta_email_activo: e.target.checked })}
                            className="w-5 h-5 rounded accent-blue-600"
                        />
                        <span className="text-sm font-bold text-gray-600 dark:text-gray-300">Activo</span>
                    </label>
                </div>
                <div className="space-y-2">
                    <label htmlFor="alertaEmail" className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">
                        Email destino
                    </label>
                    <input
                        id="alertaEmail"
                        type="email"
                        value={config.alerta_email}
                        onChange={(e) => setConfig({ ...config, alerta_email: e.target.value })}
                        disabled={!config.alerta_email_activo}
                        placeholder="tu@email.com"
                        className="w-full px-5 py-4 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-blue-500 outline-none transition-all disabled:opacity-40"
                    />
                </div>
            </AnimatedCard>

            {/* WhatsApp */}
            <AnimatedCard className="bg-white dark:bg-gray-800 p-8 rounded-4xl shadow-sm border border-gray-100 dark:border-gray-700 space-y-6">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-50 dark:bg-green-900/30 rounded-xl">
                        <MessageCircle className="text-green-600" size={22} />
                    </div>
                    <h2 className="text-lg font-black text-gray-900 dark:text-gray-100">Notificaciones por WhatsApp</h2>
                    <label className="ml-auto flex items-center gap-2 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={config.alerta_whatsapp_activo}
                            onChange={(e) => setConfig({ ...config, alerta_whatsapp_activo: e.target.checked })}
                            className="w-5 h-5 rounded accent-green-600"
                        />
                        <span className="text-sm font-bold text-gray-600 dark:text-gray-300">Activo</span>
                    </label>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label htmlFor="alertaWpp" className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">
                            Número (formato +34...)
                        </label>
                        <input
                            id="alertaWpp"
                            type="tel"
                            value={config.alerta_whatsapp}
                            onChange={(e) => setConfig({ ...config, alerta_whatsapp: e.target.value })}
                            disabled={!config.alerta_whatsapp_activo}
                            placeholder="+34612345678"
                            className="w-full px-5 py-4 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-green-500 outline-none transition-all disabled:opacity-40"
                        />
                    </div>
                    <div className="space-y-2">
                        <label htmlFor="alertaWppKey" className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">
                            API Key CallMeBot
                        </label>
                        <input
                            id="alertaWppKey"
                            type="password"
                            value={config.alerta_whatsapp_key}
                            onChange={(e) => setConfig({ ...config, alerta_whatsapp_key: e.target.value })}
                            disabled={!config.alerta_whatsapp_activo}
                            placeholder="Tu API key"
                            className="w-full px-5 py-4 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-green-500 outline-none transition-all disabled:opacity-40"
                        />
                    </div>
                </div>
            </AnimatedCard>

            {/* Grupo de Stock */}
            <AnimatedCard className="bg-white dark:bg-gray-800 p-8 rounded-4xl shadow-sm border border-gray-100 dark:border-gray-700 space-y-6">
                <h2 className="text-lg font-black text-gray-900 dark:text-gray-100">Filtrar alertas por grupo</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    Si seleccionas un grupo, solo recibirás alertas de los productos de ese grupo. Sin selección recibes alertas de todos tus productos.
                </p>
                <PremiumSelect
                    value={config.alerta_grupo_id ?? ''}
                    onChange={(val) => setConfig({ ...config, alerta_grupo_id: val })}
                    options={[
                        { value: '', label: 'Todos mis productos' },
                        ...grupos.map(g => ({ value: g.id, label: g.nombre }))
                    ]}
                    placeholder="Seleccionar grupo..."
                />
            </AnimatedCard>

            <button
                onClick={handleGuardar}
                disabled={saving}
                className="w-full flex items-center justify-center gap-3 bg-blue-600 text-white py-4 rounded-2xl font-black shadow-xl shadow-blue-200 dark:shadow-none hover:bg-blue-700 transition-all active:scale-[0.98] disabled:opacity-50"
            >
                <Save size={20} />
                {saving ? 'GUARDANDO...' : 'GUARDAR CONFIGURACIÓN'}
            </button>

            <AlertModal
                isOpen={!!successMsg}
                onClose={() => setSuccessMsg(null)}
                title="¡Listo!"
                message={successMsg}
                type="success"
            />
            <AlertModal
                isOpen={!!error}
                onClose={() => setError(null)}
                title="Error"
                message={error}
                type="error"
            />
        </div>
    )
}

export default ManagerAlertas