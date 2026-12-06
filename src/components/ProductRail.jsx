import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Flex, Heading, Link } from "@chakra-ui/react";
import ProductCard from "./ProductCard";
import { ErrorState, ProductSkeletons } from "./ProductGrid";
import useAsync from "../hooks/useAsync";
import { fetchProducts } from "../api/products";

// Horizontal scroll-snap row of products for a query (category/brand/sort).
export default function ProductRail({ title, query, viewAllTo, limit = 8, excludeId }) {
  const { data, loading, error, retry } = useAsync(
    () => fetchProducts({ ...query, limit }),
    [JSON.stringify(query), limit]
  );
  const items = data?.items.filter((p) => String(p.id) !== String(excludeId)) || [];
  if (data && items.length === 0) return null;
  return (
    <Box bg="cardBg" borderRadius={{ base: "none", md: "xl" }} p={{ base: 4, md: 6 }}>
      <Flex justify="space-between" align="baseline" mb={4}>
        <Heading size="md">{title}</Heading>
        {viewAllTo && (
          <Link as={RouterLink} to={viewAllTo} color="brand.500" fontWeight={600} fontSize="sm">View all →</Link>
        )}
      </Flex>
      {loading && <ProductSkeletons count={4} columns={{ base: 2, md: 4 }} />}
      {error && <ErrorState onRetry={retry} />}
      {data && (
        <Flex gap={4} overflowX="auto" pb={2} sx={{ scrollSnapType: "x mandatory" }}>
          {items.map((p) => (
            <Box key={p.id} flex="0 0 auto" w={{ base: "70%", sm: "44%", md: "30%", lg: "23%" }} sx={{ scrollSnapAlign: "start" }}>
              <ProductCard product={p} showCompare={false} />
            </Box>
          ))}
        </Flex>
      )}
    </Box>
  );
}
