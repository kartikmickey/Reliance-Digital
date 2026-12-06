import React, { createContext, useContext, useEffect, useState } from "react";
import * as auth from "../services/auth";
import { checkIsAdmin } from "../services/admin";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = still loading
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminChecked, setAdminChecked] = useState(false);
  useEffect(() => auth.onChange(setUser), []);

  // Admin = a document exists at admins/{uid}. The UI uses this only to show/hide
  // things; Firestore security rules are what actually protect the data.
  useEffect(() => {
    setIsAdmin(false);
    setAdminChecked(false);
    if (!user || auth.mode !== "firebase") { setAdminChecked(user !== undefined); return; }
    let live = true;
    checkIsAdmin(user.uid).then((v) => { if (live) { setIsAdmin(v); setAdminChecked(true); } });
    return () => { live = false; };
  }, [user]);

  const value = {
    user,
    loading: user === undefined,
    isAdmin,
    adminChecked,
    mode: auth.mode,
    login: auth.login,
    register: auth.register,
    logout: auth.logout,
    resetPassword: auth.resetPassword,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
