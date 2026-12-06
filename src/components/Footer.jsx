import React from "react";
import Logo from "./Logo";
import { Link as RouterLink } from "react-router-dom";
import { Box, Divider, Flex, Heading, Link, SimpleGrid, Text, VStack } from "@chakra-ui/react";

const COLUMNS = [
  { title: "Shop", links: [["Mobiles", "/mobile"], ["Televisions", "/televisions"], ["Laptops", "/laptops"], ["Audio", "/audio"], ["Home Appliances", "/homeappliances"]] },
  { title: "Account", links: [["Login", "/login"], ["Sign up", "/signup"], ["My account", "/account"], ["Cart", "/cart"], ["Wishlist", "/wishlist"], ["Orders", "/orders"]] },
  { title: "Help", links: [["Compare products", "/compare"], ["All products", "/products"]] },
];

export default function Footer() {
  return (
    <Box as="footer" bg="gray.900" color="gray.300" mt={12} pb={{ base: 24, md: 0 }}>
      <Box maxW="1400px" mx="auto" px={{ base: 5, md: 8 }} py={10}>
        <SimpleGrid columns={{ base: 2, md: 4 }} spacing={8}>
          <Box gridColumn={{ base: "1 / -1", md: "auto" }}>
            <Logo color="white" />
            <Text mt={2} fontSize="sm">A full-stack e-commerce portfolio project with an AI shopping assistant.</Text>
          </Box>
          {COLUMNS.map((c) => (
            <VStack key={c.title} align="start" spacing={2}>
              <Heading size="xs" color="white" textTransform="uppercase" letterSpacing="wider">{c.title}</Heading>
              {c.links.map(([label, to]) => (
                <Link key={to + label} as={RouterLink} to={to} fontSize="sm" _hover={{ color: "white" }}>{label}</Link>
              ))}
            </VStack>
          ))}
        </SimpleGrid>
        <Divider my={8} borderColor="gray.700" />
        <Flex justify="space-between" direction={{ base: "column", md: "row" }} gap={2} fontSize="xs" color="gray.500">
          <Text>Portfolio project - a demo store, not a real shop. No real payments. Product images belong to their owners.</Text>
          <Text>Built with React, Chakra UI, Firebase &amp; Gemini</Text>
        </Flex>
      </Box>
    </Box>
  );
}
