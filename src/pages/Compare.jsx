import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Badge, Box, Button, Heading, Image, Table, Tbody, Td, Text, Th, Thead, Tr, VStack } from "@chakra-ui/react";
import useAsync from "../hooks/useAsync";
import { fetchCatalog } from "../api/products";
import { useShop } from "../context/ShopContext";
import { ErrorState } from "../components/ProductGrid";
import { formatINR, shortName } from "../utils/format";

export default function Compare() {
  const { compare, toggleCompare, addToCart } = useShop();
  const { data, error, retry } = useAsync(fetchCatalog, []);
  if (error) return <ErrorState onRetry={retry} />;
  const items = (data || []).filter((p) => compare.includes(p.id));
  if (items.length < 2)
    return (
      <VStack py={16} spacing={3} px={4} textAlign="center">
        <Heading size="md">Pick at least two products to compare</Heading>
        <Text color="muted">Tick “Compare” on product cards.</Text>
        <Button as={RouterLink} to="/products" variant="brand">Browse products</Button>
      </VStack>
    );
  const best = Math.min(...items.map((p) => p.price));
  const maxDisc = Math.max(...items.map((p) => p.save));
  const rows = [
    ["Price", (p) => <Text fontWeight={800}>{formatINR(p.price)} {p.price === best && <Badge colorScheme="green">Lowest</Badge>}</Text>],
    ["MRP", (p) => formatINR(p.mrp)],
    ["Discount", (p) => <>{p.save}% {p.save === maxDisc && <Badge colorScheme="green">Best</Badge>}</>],
    ["EMI / month", (p) => formatINR(p.emi)],
    ["Warranty", (p) => `${p.warranty} year(s)`],
    ["Brand", (p) => p.brand],
    ["Key features", (p) => <Box as="ul" pl={4}>{p.keyfeatures?.map((f) => <li key={f}>{f}</li>)}</Box>],
  ];
  return (
    <Box maxW="1400px" mx="auto" px={{ base: 3, md: 6 }} py={6}>
      <Heading size="lg" mb={5}>Compare products</Heading>
      <Box overflowX="auto" bg="cardBg" borderWidth="1px" borderRadius="xl">
        <Table size="sm" minW="640px" sx={{ "td, th": { verticalAlign: "top", py: 3 } }}>
          <Thead>
            <Tr>
              <Th w="120px" />
              {items.map((p) => (
                <Th key={p.id} textTransform="none" whiteSpace="normal">
                  <VStack align="start">
                    <Image src={p.img} alt="" h="90px" objectFit="contain" bg="white" />
                    <Text as={RouterLink} to={`/products/${p.id}`} noOfLines={2} fontSize="sm">{shortName(p.name)}</Text>
                    <Button size="xs" variant="brand" onClick={() => addToCart(p)}>Add to cart</Button>
                    <Button size="xs" variant="link" onClick={() => toggleCompare(p.id)}>Remove</Button>
                  </VStack>
                </Th>
              ))}
            </Tr>
          </Thead>
          <Tbody>
            {rows.map(([label, render]) => (
              <Tr key={label}><Td fontWeight={700}>{label}</Td>{items.map((p) => <Td key={p.id}>{render(p)}</Td>)}</Tr>
            ))}
          </Tbody>
        </Table>
      </Box>
    </Box>
  );
}
