import { useState } from "react";
import api from "../api/axios";
import { AuthContext } from "./auth";
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });
  const register = async (username, email, password) => {
    const res = await api.post("/auth/register", {
      username,
      email,
      password,
    });
    return res.data;
  };
  const resendOtp = async (email, challengeToken) => {
    const res = await api.post("/auth/resend-otp", {
      email,
      challengeToken,
    });
    return res.data;
  };
  const storeSession = (session) => {
    const { accessToken, user: userData } = session;
    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
    return userData;
  };
  const login = async (email, password) => {
    sessionStorage.removeItem("emailVerificationChallenge");
    const res = await api.post("/auth/login", { email, password });
    return storeSession(res.data.data);
  };
  const verifyEmail = async (email, otp, challengeToken) => {
    const res = await api.post("/auth/verify-email", {
      email,
      otp,
      challengeToken,
    });
    const session = res.data?.data;
    if (session?.accessToken && session?.user) {
      storeSession(session);
    }
    sessionStorage.removeItem("emailVerificationChallenge");
    return res.data;
  };
  const forgotPassword = async (email) => {
    const res = await api.post("/auth/forgot-password", { email });
    return res.data;
  };
  const resetPassword = async (email, otp, newPassword) => {
    const res = await api.post("/auth/reset-password", {
      email,
      otp,
      newPassword,
    });
    return res.data;
  };
  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("user");
      sessionStorage.removeItem("emailVerificationChallenge");
      setUser(null);
    }
  };
  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        register,
        verifyEmail,
        resendOtp,
        login,
        forgotPassword,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};