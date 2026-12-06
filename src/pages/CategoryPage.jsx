import { BRAND } from "../brand";
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Box, Button, Checkbox, Drawer, DrawerBody, DrawerCloseButton, DrawerContent, DrawerHeader, DrawerOverlay,
  Flex, Heading, HStack, Input, Select, Stack, Text, useDisclosure, VStack, Wrap, Tag, TagCloseButton, TagLabel,
} from "@chakra-ui/react";
import { FiSliders } from "react-icons/fi";
import ProductGrid, { ErrorState, ProductSkeletons } from "../components/ProductGrid";
import useAsync from "../hooks/useAsync";
import { fetchBrands, fetchProducts } from "../api/products";
import { formatINR } from "../utils/format";

const PAGE_SIZE = 12;
const SORTS = {
  relevance: { label: "Relevance" },
  price_asc: { label: "Price: low to high", sort: "price", order: "asc" },
  price_desc: { label: "Price: high to low", sort: "price", order: "desc" },
  discount: { label: "Discount", sort: "save", order: "desc" },
};

function Filters({ brands, params, update }) {
  const [min, setMin] = useState(params.get("min") || "");
  const [max, setMax] = useState(params.get("max") || "");
  useEffect(() => { setMin(params.get("min") || ""); setMax(params.get("max") || ""); }, [params]);
  const brand = params.get("brand");
  return (
    <VStack align="stretch" spacing={6}>
      <Box>
        <Heading size="xs" textTransform="uppercase" mb={3}>Price</Heading>
        <HStack>
          <Input size="sm" type="number" min={0} placeholder="Min" value={min} onChange={(e) => setMin(e.target.value)} aria-label="Minimum price" />
          <Text>–</Text>
          <Input size="sm" type="number" min={0} placeholder="Max" value={max} onChange={(e) => setMax(e.target.value)} aria-label="Maximum price" />
        </HStack>
        <Button size="sm" mt={2} w="100%" variant="navy" onClick={() => update({ min, max })}>Apply</Button>
      </Box>
      {brands.length > 0 && (
        <Box>
          <Heading size="xs" textTransform="uppercase" mb={3}>Brand</Heading>
          <Stack spacing={1.5} maxH="260px" overflowY="auto">
            {brands.map((b) => (
              <Checkbox key={b} size="sm" isChecked={brand === b} onChange={() => update({ brand: brand === b ? "" : b })}>{b}</Checkbox>
            ))}
          </Stack>
        </Box>
      )}
    </VStack>
  );
}

// One generic listing page for every category (and the search/all-products view).
export default function CategoryPage({ title, category }) {
  const [params, setParams] = useSearchParams();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const q = params.get("q") || "";
  const brand = params.get("brand") || "";
  const min = params.get("min") || "";
  const max = params.get("max") || "";
  const sortKey = SORTS[params.get("sort")] ? params.get("sort") : "relevance";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };

  const brandsState = useAsync(() => fetchBrands(category), [category]);
  const { data, loading, error, retry } = useAsync(
    () =>
      fetchProducts({
        page, limit: PAGE_SIZE, q, category, brand, minPrice: min, maxPrice: max,
        sort: SORTS[sortKey].sort, order: SORTS[sortKey].order,
      }),
    [page, q, category, brand, min, max, sortKey]
  );
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  useEffect(() => { document.title = `${title} | ${BRAND.name}`; }, [title]);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [page]);

  const chips = [
    q && ["q", `“${q}”`], brand && ["brand", brand],
    min && ["min", `Min ${formatINR(min)}`], max && ["max", `Max ${formatINR(max)}`],
  ].filter(Boolean);
  const filters = <Filters brands={brandsState.data || []} params={params} update={update} />;

  return (
    <Box maxW="1400px" mx="auto" px={{ base: 3, md: 6 }} py={6}>
      <Flex justify="space-between" align="center" wrap="wrap" gap={3} mb={4}>
        <Box>
          <Heading size="lg">{title}</Heading>
          {data && <Text color="muted" fontSize="sm">{data.total} products</Text>}
        </Box>
        <HStack>
          <Button display={{ base: "inline-flex", lg: "none" }} leftIcon={<FiSliders />} size="sm" variant="outline" onClick={onOpen}>Filters</Button>
          <Select size="sm" w="210px" borderRadius="lg" value={sortKey} onChange={(e) => update({ sort: e.target.value === "relevance" ? "" : e.target.value })} aria-label="Sort products">
            {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
          </Select>
        </HStack>
      </Flex>

      {chips.length > 0 && (
        <Wrap mb={4}>
          {chips.map(([k, label]) => (
            <Tag key={k} colorScheme="blue" borderRadius="full"><TagLabel>{label}</TagLabel><TagCloseButton onClick={() => update({ [k]: "" })} /></Tag>
          ))}
        </Wrap>
      )}

      <Flex gap={8} align="flex-start">
        <Box display={{ base: "none", lg: "block" }} w="250px" flexShrink={0} bg="cardBg" p={5} borderRadius="xl" borderWidth="1px" position="sticky" top="150px">
          {filters}
        </Box>
        <Box flex={1} minW={0}>
          {loading && <ProductSkeletons count={8} />}
          {error && <ErrorState onRetry={retry} />}
          {data && !loading && <ProductGrid products={data.items} />}
          {data && pages > 1 && (
            <HStack justify="center" mt={8} spacing={3}>
              <Button size="sm" variant="outline" isDisabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Previous</Button>
              <Text fontSize="sm">Page {page} of {pages}</Text>
              <Button size="sm" variant="outline" isDisabled={page >= pages} onClick={() => update({ page: String(page + 1) })}>Next</Button>
            </HStack>
          )}
        </Box>
      </Flex>

      <Drawer isOpen={isOpen} onClose={onClose} placement="bottom">
        <DrawerOverlay />
        <DrawerContent borderTopRadius="xl" maxH="85vh">
          <DrawerCloseButton /><DrawerHeader>Filters</DrawerHeader>
          <DrawerBody pb={6}>
            {filters}
            <Button mt={5} w="100%" variant="brand" onClick={onClose}>Show results</Button>
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </Box>
  );
}
