import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Heading, Text, VStack } from "@chakra-ui/react";
import ProductGrid from "../components/ProductGrid";
import { useShop } from "../context/ShopContext";

export default function Wishlist() {
  const { wishlist } = useShop();
  return (
    <Box maxW="1400px" mx="auto" px={{ base: 3, md: 6 }} py={6}>
      <Heading size="lg" mb={5}>Wishlist ({wishlist.length})</Heading>
      {wishlist.length ? <ProductGrid products={wishlist} /> : (
        <VStack py={16} spacing={3}>
          <Text color="muted">Tap the heart on any product to save it here.</Text>
          <Button as={RouterLink} to="/products" variant="brand">Browse products</Button>
        </VStack>
      )}
    </Box>
  );
}
