import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Badge, Box, Button, Checkbox, Flex, IconButton, Image, Text, Tooltip } from "@chakra-ui/react";
import { FiHeart, FiShoppingCart } from "react-icons/fi";
import { FaHeart } from "react-icons/fa";
import { formatINR, shortName } from "../utils/format";
import { useShop } from "../context/ShopContext";

export default function ProductCard({ product, showCompare = true }) {
  const { addToCart, toggleWishlist, inWishlist, compare, toggleCompare } = useShop();
  const liked = inWishlist(product.id);
  return (
    <Flex
      direction="column" bg="cardBg" borderWidth="1px" borderRadius="xl" overflow="hidden"
      position="relative" h="100%" transition="all .2s"
      _hover={{ shadow: "lg", transform: "translateY(-2px)" }}
    >
      {product.save > 0 && (
        <Badge position="absolute" top={3} left={3} colorScheme="green" borderRadius="md" px={2} zIndex={1}>
          {product.save}% off
        </Badge>
      )}
      <Tooltip label={liked ? "Remove from wishlist" : "Add to wishlist"}>
        <IconButton
          aria-label="Toggle wishlist" icon={liked ? <FaHeart /> : <FiHeart />}
          onClick={() => toggleWishlist(product)}
          position="absolute" top={2} right={2} zIndex={1} size="sm" variant="ghost" isRound
          color={liked ? "brand.500" : "gray.500"} bg="blackAlpha.50"
        />
      </Tooltip>
      <Box as={RouterLink} to={`/products/${product.id}`} p={4} pb={0} display="block" bg="white">
        <Image
          src={product.img} alt={shortName(product.name)} loading="lazy"
          h={{ base: "130px", md: "180px" }} mx="auto" objectFit="contain"
        />
      </Box>
      <Flex direction="column" flex={1} p={4} gap={2}>
        <Text fontSize="xs" color="muted" textTransform="uppercase" letterSpacing="wide">{product.brand}</Text>
        <Text
          as={RouterLink} to={`/products/${product.id}`} noOfLines={2}
          fontSize={{ base: "sm", md: "md" }} fontWeight={600} minH="2.8em" _hover={{ color: "brand.500" }}
        >
          {shortName(product.name)}
        </Text>
        <Flex align="baseline" gap={2} wrap="wrap" mt="auto">
          <Text fontSize="xl" fontWeight={800} color="navy.500" _dark={{ color: "blue.200" }}>{formatINR(product.price)}</Text>
          {product.mrp > product.price && <Text fontSize="sm" color="muted" textDecoration="line-through">{formatINR(product.mrp)}</Text>}
        </Flex>
        {product.emi > 0 && <Text fontSize="xs" color="muted">EMI from {formatINR(product.emi)}/mo</Text>}
        <Button variant="brand" size="sm" leftIcon={<FiShoppingCart />} onClick={() => addToCart(product)} isDisabled={product.stock === 0}>{product.stock === 0 ? "Out of stock" : "Add to cart"}</Button>
        {showCompare && (
          <Checkbox size="sm" isChecked={compare.includes(product.id)} onChange={() => toggleCompare(product.id)}>Compare</Checkbox>
        )}
      </Flex>
    </Flex>
  );
}
