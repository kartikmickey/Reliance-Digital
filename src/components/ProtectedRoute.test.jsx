import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ChakraProvider } from "@chakra-ui/react";
import ProtectedRoute from "./ProtectedRoute";
import { useAuth } from "../context/AuthContext";

jest.mock("../context/AuthContext", () => ({ useAuth: jest.fn() }));

const renderAt = (ui) =>
  render(
    <ChakraProvider>
      <MemoryRouter initialEntries={["/secret"]}>
        <Routes>
          <Route path="/login" element={<p>login page</p>} />
          <Route path="/secret" element={ui} />
        </Routes>
      </MemoryRouter>
    </ChakraProvider>
  );

test("redirects guests to the login page", () => {
  useAuth.mockReturnValue({ user: null, loading: false });
  renderAt(<ProtectedRoute><p>secret</p></ProtectedRoute>);
  expect(screen.getByText("login page")).toBeInTheDocument();
});

test("lets signed-in users through", () => {
  useAuth.mockReturnValue({ user: { uid: "u" }, loading: false });
  renderAt(<ProtectedRoute><p>secret</p></ProtectedRoute>);
  expect(screen.getByText("secret")).toBeInTheDocument();
});

test("blocks signed-in non-admins from admin routes", () => {
  useAuth.mockReturnValue({ user: { uid: "u" }, loading: false, isAdmin: false, adminChecked: true });
  renderAt(<ProtectedRoute admin><p>secret</p></ProtectedRoute>);
  expect(screen.getByText("Admins only")).toBeInTheDocument();
  expect(screen.queryByText("secret")).toBeNull();
});

test("allows admins into admin routes", () => {
  useAuth.mockReturnValue({ user: { uid: "u" }, loading: false, isAdmin: true, adminChecked: true });
  renderAt(<ProtectedRoute admin><p>secret</p></ProtectedRoute>);
  expect(screen.getByText("secret")).toBeInTheDocument();
});
