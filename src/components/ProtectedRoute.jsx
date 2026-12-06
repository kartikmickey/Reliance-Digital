import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Button, Center, Heading, Spinner, Text, VStack } from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children, admin = false }) {
  const { user, loading, isAdmin, adminChecked } = useAuth();
  const loc = useLocation();
  if (loading || (admin && user && !adminChecked)) return <Center py={20}><Spinner size="xl" color="brand.500" /></Center>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (admin && !isAdmin)
    return (
      <VStack py={20} px={4} spacing={3} textAlign="center">
        <Heading size="lg">Admins only</Heading>
        <Text color="muted">Your account doesn't have admin access.</Text>
        <Button as={RouterLink} to="/" variant="brand">Back to store</Button>
      </VStack>
    );
  return children;
}
