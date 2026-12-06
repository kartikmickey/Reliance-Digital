import React, { useState } from "react";
import { Link as RouterLink, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Alert, AlertIcon, Box, Button, FormControl, FormErrorMessage, FormLabel, Heading, Input, InputGroup, InputRightElement, Link, Stack, Text, useToast } from "@chakra-ui/react";
import { useAuth } from "../context/AuthContext";

const friendly = (e) => {
  const c = e.code || "";
  if (c.includes("email-already")) return "An account with this email already exists.";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found")) return "Incorrect email or password.";
  if (c.includes("weak-password")) return "Password should be at least 6 characters.";
  if (c.includes("too-many")) return "Too many attempts. Please try again later.";
  return e.message || "Something went wrong.";
};

export default function AuthPage({ signup }) {
  const { user, login, register, resetPassword, mode } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dest = loc.state?.from || "/";
  if (user) return <Navigate to={dest} replace />;

  const bad = {
    name: signup && f.name.trim().length < 2,
    email: !/^\S+@\S+\.\S+$/.test(f.email),
    password: f.password.length < 6,
  };
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (bad.name || bad.email || bad.password) return setError("Please fix the highlighted fields.");
    setBusy(true);
    try {
      if (signup) await register(f); else await login(f);
      toast({ title: signup ? "Account created" : "Welcome back!", status: "success", duration: 2500 });
      navigate(dest, { replace: true });
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    setError("");
    if (bad.email) return setError("Enter your email above first, then click “Forgot password?”.");
    try {
      await resetPassword(f.email);
    } catch (err) {
      // Don't reveal whether an account exists for this email.
      if (!(err.code || "").includes("user-not-found")) return setError(friendly(err));
    }
    toast({ title: "Check your inbox", description: "If an account exists for that email, a reset link is on its way.", status: "info", duration: 6000 });
  };

  const invalid = (k) => Boolean(error && bad[k]);
  return (
    <Box maxW="440px" mx="auto" px={4} py={{ base: 8, md: 14 }}>
      <Box bg="cardBg" borderWidth="1px" borderRadius="xl" p={{ base: 5, md: 8 }} shadow="md" as="form" onSubmit={submit} noValidate>
        <Heading size="lg" mb={1}>{signup ? "Create your account" : "Welcome back"}</Heading>
        <Text color="muted" mb={5}>{signup ? "Save your cart, wishlist and orders." : "Sign in to continue."}</Text>
        {mode === "demo" && <Alert status="info" borderRadius="md" mb={4} fontSize="sm"><AlertIcon />Demo mode: accounts are stored only in this browser.</Alert>}
        {error && <Alert status="error" borderRadius="md" mb={4} fontSize="sm"><AlertIcon />{error}</Alert>}
        <Stack spacing={4}>
          {signup && (
            <FormControl isInvalid={invalid("name")}><FormLabel>Name</FormLabel><Input value={f.name} onChange={set("name")} autoComplete="name" /><FormErrorMessage>Enter your name</FormErrorMessage></FormControl>
          )}
          <FormControl isInvalid={invalid("email")}><FormLabel>Email</FormLabel><Input type="email" value={f.email} onChange={set("email")} autoComplete="email" /><FormErrorMessage>Enter a valid email</FormErrorMessage></FormControl>
          <FormControl isInvalid={invalid("password")}>
            <FormLabel>Password</FormLabel>
            <InputGroup>
              <Input type={show ? "text" : "password"} value={f.password} onChange={set("password")} autoComplete={signup ? "new-password" : "current-password"} />
              <InputRightElement w="4.5rem"><Button h="1.6rem" size="xs" onClick={() => setShow((s) => !s)}>{show ? "Hide" : "Show"}</Button></InputRightElement>
            </InputGroup>
            <FormErrorMessage>At least 6 characters</FormErrorMessage>
            {!signup && mode === "firebase" && <Button variant="link" size="xs" mt={2} colorScheme="brand" onClick={forgot}>Forgot password?</Button>}
          </FormControl>
          <Button type="submit" variant="brand" size="lg" isLoading={busy}>{signup ? "Sign up" : "Sign in"}</Button>
          <Text fontSize="sm" textAlign="center">
            {signup ? "Already have an account? " : "New here? "}
            <Link as={RouterLink} to={signup ? "/login" : "/signup"} state={loc.state} color="brand.500" fontWeight={700}>{signup ? "Sign in" : "Create an account"}</Link>
          </Text>
        </Stack>
      </Box>
    </Box>
  );
}
