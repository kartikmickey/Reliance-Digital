import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Button, Heading, Text, VStack } from "@chakra-ui/react";

export default function NotFound() {
  return (
    <VStack py={24} spacing={4} px={4} textAlign="center">
      <Heading size="4xl" color="brand.500">404</Heading>
      <Text fontSize="xl" fontWeight={600}>This page doesn't exist</Text>
      <Button as={RouterLink} to="/" variant="brand">Back to home</Button>
    </VStack>
  );
}
