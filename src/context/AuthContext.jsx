import { createContext, useContext, useState, useEffect } from "react";
import api, { setApiToken } from "../api/axios";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [accessToken, setAccessToken] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const restoreSession = async () => {
            try {
                const res = await api.post("/auth/refreshToken");

                const token = res.data.data.accessToken;

                setAccessToken(token);
                setApiToken(token);

                await fetchProfile(token);

            } catch (err) {
                setAccessToken(null);
                setApiToken(null);
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        restoreSession();
    }, []);

    const fetchProfile = async (token) => {
        try {
            const res = await api.get("/user/me", {
                headers: { Authorization: `Bearer ${token}` },
            });
            setUser(res.data.data);
        } catch (err) {
            setUser(null);
            setAccessToken(null);
        }
    };

    const login = async (email, password) => {
    const res = await api.post("/auth/login", {
        email,
        password
    });

    const token = res.data.data.accessToken;

    setAccessToken(token);
    setApiToken(token);

    await fetchProfile(token);
};

const register = async (username, email, password) => {
    const res = await api.post("/auth/register", {
        username,
        email,
        password
    });

    return res.data;
};

    const logout = async () => {
        try {
            await api.post("/auth/logout");
        } finally {
            setAccessToken(null);
            setApiToken(null);
            setUser(null);
        }
    };

    // Attach token to axios
    useEffect(() => {
        if (accessToken) {
            api.defaults.headers.common["Authorization"] = `Bearer ${accessToken}`;
        } else {
            delete api.defaults.headers.common["Authorization"];
        }
    }, [accessToken]);

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                login,
                register,
                logout,
                isAuthenticated: !!user,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);