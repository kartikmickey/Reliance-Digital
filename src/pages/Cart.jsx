import React from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { Box, Button, Divider, Flex, Heading, HStack, IconButton, Image, SimpleGrid, Stack, Text, VStack } from "@chakra-ui/react";
import { DeleteIcon } from "@chakra-ui/icons";
import { useShop } from "../context/ShopContext";
import { formatINR, shortName } from "../utils/format";

export function Summary({ totals, children }) {
  return (
    <Box bg="cardBg" borderWidth="1px" borderRadius="xl" p={5} position={{ lg: "sticky" }} top="150px">
      <Heading size="sm" mb={4}>Order summary</Heading>
      <VStack align="stretch" spacing={2} fontSize="sm">
        <Flex justify="space-between"><Text>Price ({totals.count} items)</Text><Text>{formatINR(totals.mrpTotal)}</Text></Flex>
        <Flex justify="space-between" color="green.500"><Text>Discount</Text><Text>−{formatINR(totals.savings)}</Text></Flex>
        {totals.coupon && <Flex justify="space-between" color="green.500"><Text>Coupon ({totals.coupon.code})</Text><Text>−{formatINR(totals.coupon.amount)}</Text></Flex>}
        <Flex justify="space-between"><Text>Delivery</Text><Text>{totals.delivery ? formatINR(totals.delivery) : "FREE"}</Text></Flex>
        <Divider />
        <Flex justify="space-between" fontWeight={800} fontSize="lg"><Text>Total</Text><Text>{formatINR(totals.total)}</Text></Flex>
        {totals.savings > 0 && <Text color="green.500" fontWeight={600}>You'll save {formatINR(totals.savings)} on this order</Text>}
      </VStack>
      {children}
    </Box>
  );
}

export default function Cart() {
  const { cart, setQty, removeFromCart, totals } = useShop();
  const navigate = useNavigate();

  if (!cart.length)
    return (
      <VStack py={20} spacing={4} px={4} textAlign="center">
        <Heading size="lg">Your cart is empty</Heading>
        <Text color="muted">Looks like you haven't added anything yet.</Text>
        <Button as={RouterLink} to="/products" variant="brand">Continue shopping</Button>
      </VStack>
    );

  return (
    <Box maxW="1100px" mx="auto" px={{ base: 3, md: 6 }} py={6}>
      <Heading size="lg" mb={5}>Shopping cart ({totals.count})</Heading>
      <SimpleGrid columns={{ base: 1, lg: 3 }} spacing={6} alignItems="start">
        <Stack gridColumn={{ lg: "span 2" }} spacing={3}>
          {cart.map((i) => (
            <Flex key={i.id} bg="cardBg" borderWidth="1px" borderRadius="xl" p={4} gap={4}>
              <Box as={RouterLink} to={`/products/${i.id}`} flexShrink={0} aria-label={shortName(i.name)}><Image src={i.img} alt="" boxSize={{ base: "80px", md: "110px" }} objectFit="contain" bg="white" borderRadius="md" /></Box>
              <Flex direction="column" flex={1} minW={0} gap={1}>
                <Text as={RouterLink} to={`/products/${i.id}`} fontWeight={600} noOfLines={2}>{shortName(i.name)}</Text>
                <Text fontSize="xs" color="muted">{i.brand}</Text>
                <HStack mt="auto" justify="space-between" wrap="wrap">
                  <HStack borderWidth="1px" borderRadius="lg" spacing={0}>
                    <Button size="xs" variant="ghost" onClick={() => setQty(i.id, i.qty - 1)} isDisabled={i.qty <= 1} aria-label="Decrease quantity">−</Button>
                    <Text w="28px" textAlign="center" fontSize="sm" fontWeight={700}>{i.qty}</Text>
                    <Button size="xs" variant="ghost" onClick={() => setQty(i.id, i.qty + 1)} isDisabled={i.qty >= 5} aria-label="Increase quantity">+</Button>
                  </HStack>
                  <Text fontWeight={800} fontSize="lg">{formatINR(i.price * i.qty)}</Text>
                </HStack>
              </Flex>
              <IconButton aria-label="Remove item" icon={<DeleteIcon />} size="sm" variant="ghost" colorScheme="red" onClick={() => removeFromCart(i.id)} />
            </Flex>
          ))}
        </Stack>
        <Summary totals={totals}>
          <Button mt={5} w="100%" size="lg" variant="brand" onClick={() => navigate("/checkout")}>Proceed to checkout</Button>
        </Summary>
      </SimpleGrid>
    </Box>
  );
}
