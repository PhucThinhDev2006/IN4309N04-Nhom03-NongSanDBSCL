import { createContext, useContext, useState, type ReactNode } from 'react';
import { api, loadSession, saveSession } from '../services/api';
import type { AuthSession, CartItem } from '../types/api';

interface AuthContextValue {
    session: AuthSession | null;
    setSession: (s: AuthSession | null) => void;
    logout: () => Promise<void>;
    cart: CartItem[];
    addToCart: (item: CartItem) => void;
    removeFromCart: (batchId: string) => void;
    clearCart: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [session, setSessionState] = useState<AuthSession | null>(() => loadSession());
    const [cart, setCart] = useState<CartItem[]>([]);

    const setSession = (s: AuthSession | null) => {
        saveSession(s);
        setSessionState(s);
    };

    const logout = async () => {
        try {
        if (session) await api.post('/api/auth/logout');
        } finally {
        setSession(null);
        setCart([]);
        }
    };

    const addToCart = (item: CartItem) => {
        setCart((prev) => {
        const idx = prev.findIndex((c) => c.batchId === item.batchId);
        if (idx === -1) return [...prev, item];
        return prev.map((c, i) =>
            i === idx ? { ...c, quantity: Math.min(c.maxStock, c.quantity + item.quantity) } : c
        );
        });
    };

    const removeFromCart = (batchId: string) => setCart((prev) => prev.filter((c) => c.batchId !== batchId));
    const clearCart = () => setCart([]);

    return (
        <AuthContext.Provider value={{ session, setSession, logout, cart, addToCart, removeFromCart, clearCart }}>
        {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth phải được dùng bên trong AuthProvider.');
    return ctx;
}