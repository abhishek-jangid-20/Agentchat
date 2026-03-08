import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authAPI } from '../api/api'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null)
    const [token, setToken] = useState(() => localStorage.getItem('token'))
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchMe = async () => {
            if (!token) { setLoading(false); return }
            try {
                const { data } = await authAPI.getMe()
                setUser(data.data.user)
            } catch {
                // Token invalid — clear session
                localStorage.removeItem('token')
                setToken(null)
                setUser(null)
            } finally {
                setLoading(false)
            }
        }
        fetchMe()
    }, [token])

    const login = useCallback((userData, authToken) => {
        localStorage.setItem('token', authToken)
        setToken(authToken)
        setUser(userData)
    }, [])

    const logout = useCallback(async () => {
        try {
            // Inform backend to revoke session (fire-and-forget)
            await authAPI.logout()
        } catch {
            // ignore errors — still clear client state
        } finally {
            localStorage.removeItem('token')
            setToken(null)
            setUser(null)
        }
    }, [])

    return (
        <AuthContext.Provider value={{ user, token, loading, login, logout, setUser }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => useContext(AuthContext)
