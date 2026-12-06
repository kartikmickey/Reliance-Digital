import React from "react";
import { Box, Button, Center, SimpleGrid, Skeleton, SkeletonText, Text, VStack } from "@chakra-ui/react";
import ProductCard from "./ProductCard";

export const gridCols = { base: 2, md: 3, xl: 4 };

export function ProductSkeletons({ count = 8, columns = gridCols }) {
  return (
    <SimpleGrid columns={columns} spacing={{ base: 3, md: 5 }}>
      {Array.from({ length: count }).map((_, i) => (
        <Box key={i} bg="cardBg" borderWidth="1px" borderRadius="xl" p={4}>
          <Skeleton h="150px" borderRadius="md" />
          <SkeletonText mt={4} noOfLines={3} />
          <Skeleton h="32px" mt={4} borderRadius="lg" />
        </Box>
      ))}
    </SimpleGrid>
  );
}

export function ErrorState({ onRetry, message }) {
  return (
    <Center py={16} px={4}>
      <VStack spacing={3}>
        <Text fontSize="lg" fontWeight={700}>Something went wrong</Text>
        <Text color="muted" textAlign="center" maxW="420px">
          {message || "We couldn't load the products. The server may be waking up - please try again in a few seconds."}
        </Text>
        {onRetry && <Button variant="navy" onClick={onRetry}>Try again</Button>}
      </VStack>
    </Center>
  );
}

export default function ProductGrid({ products, columns = gridCols }) {
  if (!products.length)
    return (
      <Center py={16}>
        <VStack>
          <Text fontSize="xl" fontWeight={700}>No products match your filters</Text>
          <Text color="muted">Try clearing a filter or searching for something else.</Text>
        </VStack>
      </Center>
    );
  return (
    <SimpleGrid columns={columns} spacing={{ base: 3, md: 5 }}>
      {products.map((p) => <ProductCard key={p.id} product={p} />)}
    </SimpleGrid>
  );
}
