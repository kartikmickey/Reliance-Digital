import React from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { Badge, Box, Button, Flex, Heading, HStack, Image, Skeleton, Stack, Text, VStack } from "@chakra-ui/react";
import { CheckCircleIcon } from "@chakra-ui/icons";
import { useAuth } from "../context/AuthContext";
import { getOrder, getOrders } from "../services/orders";
import useAsync from "../hooks/useAsync";
import { ErrorState } from "../components/ProductGrid";
import { formatINR, shortName } from "../utils/format";

export function OrderSuccess() {
  const { id } = useParams();
  const { data: order } = useAsync(() => getOrder(id), [id]);
  return (
    <VStack py={16} px={4} spacing={4} textAlign="center">
      <CheckCircleIcon boxSize={16} color="green.500" />
      <Heading size="lg">Order placed!</Heading>
      <Text color="muted">Thanks for shopping. Your order <b>{id}</b> is confirmed{order ? ` - total ${formatINR(order.totals.total)}` : ""}.</Text>
      <HStack>
        <Button as={RouterLink} to="/orders" variant="navy">View orders</Button>
        <Button as={RouterLink} to="/" variant="outline">Continue shopping</Button>
      </HStack>
    </VStack>
  );
}

export default function Orders() {
  const { user } = useAuth();
  const { data, loading, error, retry } = useAsync(() => getOrders(user.uid), [user.uid]);
  const orders = data || [];
  return (
    <Box maxW="900px" mx="auto" px={{ base: 3, md: 6 }} py={6}>
      <Heading size="lg" mb={5}>My orders</Heading>
      {loading && <Stack><Skeleton h="110px" borderRadius="xl" /><Skeleton h="110px" borderRadius="xl" /></Stack>}
      {error && <ErrorState onRetry={retry} message="We couldn't load your orders. Please try again." />}
      {!loading && !error && !orders.length && <Text color="muted">You haven't placed any orders yet.</Text>}
      <Stack spacing={4}>
        {orders.map((o) => (
          <Box key={o.id} bg="cardBg" borderWidth="1px" borderRadius="xl" p={4}>
            <Flex justify="space-between" wrap="wrap" gap={2} mb={3}>
              <Box><Text fontWeight={700}>Order {o.id}</Text><Text fontSize="xs" color="muted">{new Date(o.placedAt).toLocaleString("en-IN")}</Text></Box>
              <HStack><Badge colorScheme="green" textTransform="capitalize">{o.status || "confirmed"}</Badge><Text fontWeight={800}>{formatINR(o.totals.total)}</Text></HStack>
            </Flex>
            <Stack spacing={2}>
              {o.items.map((i) => (
                <HStack key={i.id} as={RouterLink} to={`/products/${i.id}`}>
                  <Image src={i.img} alt="" boxSize="48px" objectFit="contain" bg="white" borderRadius="md" />
                  <Text fontSize="sm" noOfLines={1} flex={1}>{shortName(i.name)}</Text>
                  <Text fontSize="sm" color="muted">× {i.qty}</Text>
                </HStack>
              ))}
            </Stack>
          </Box>
        ))}
      </Stack>
    </Box>
  );
}
