import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Flex, Heading, Icon, SimpleGrid, Text, VStack } from "@chakra-ui/react";
import { FiHeadphones, FiHome, FiMonitor, FiRefreshCw, FiShield, FiSmartphone, FiTruck, FiTv, FiZap } from "react-icons/fi";
import Carousel from "../components/Carousel";
import ProductRail from "../components/ProductRail";
import ProductCard from "../components/ProductCard";
import { heroSlides, launchSlides, perks } from "../data/homeContent";
import { useShop } from "../context/ShopContext";

const Section = ({ title, children }) => (
  <Box bg="cardBg" borderRadius={{ base: "none", md: "xl" }} p={{ base: 4, md: 6 }}>
    {title && <Heading size="md" mb={4}>{title}</Heading>}
    {children}
  </Box>
);

const TILES = [
  { label: "Mobiles", to: "/mobile", icon: FiSmartphone },
  { label: "Televisions", to: "/televisions", icon: FiTv },
  { label: "Laptops", to: "/laptops", icon: FiMonitor },
  { label: "Audio", to: "/audio", icon: FiHeadphones },
  { label: "Home Appliances", to: "/homeappliances", icon: FiHome },
];
const PERK_ICONS = { truck: FiTruck, refresh: FiRefreshCw, shield: FiShield, zap: FiZap };

export default function Home() {
  const { recent } = useShop();
  return (
    <VStack spacing={{ base: 2, md: 4 }} align="stretch" maxW="1400px" mx="auto" py={{ base: 0, md: 4 }} px={{ md: 4 }}>
      <Carousel slides={heroSlides} />

      <SimpleGrid columns={{ base: 2, md: 4 }} spacing={{ base: 2, md: 4 }} px={{ base: 2, md: 0 }}>
        {perks.map((p) => (
          <Flex key={p.title} bg="cardBg" borderRadius="xl" p={4} gap={3} align="center">
            <Icon as={PERK_ICONS[p.icon]} boxSize={6} color="brand.500" flexShrink={0} />
            <Box><Text fontWeight={700} fontSize="sm">{p.title}</Text><Text fontSize="xs" color="muted">{p.sub}</Text></Box>
          </Flex>
        ))}
      </SimpleGrid>

      <Section title="Shop by category">
        <SimpleGrid columns={{ base: 3, md: 5 }} spacing={{ base: 3, md: 5 }}>
          {TILES.map((t) => (
            <VStack key={t.label} as={RouterLink} to={t.to} spacing={3} p={{ base: 3, md: 6 }} borderRadius="xl" borderWidth="1px"
                    transition="all .2s" _hover={{ color: "brand.500", borderColor: "brand.500", shadow: "md" }}>
              <Icon as={t.icon} boxSize={{ base: 7, md: 10 }} />
              <Text fontSize={{ base: "xs", md: "sm" }} textAlign="center" fontWeight={700}>{t.label}</Text>
            </VStack>
          ))}
        </SimpleGrid>
      </Section>

      <ProductRail title="Trending laptops" query={{ category: "Laptop", sort: "save", order: "desc" }} viewAllTo="/laptops" />
      <ProductRail title="Top deals on mobiles" query={{ category: "Mobile", sort: "save", order: "desc" }} viewAllTo="/mobile" />

      <ProductRail title="HP special - laptops & peripherals" query={{ category: "Laptop", brand: "HP" }} viewAllTo="/laptops?brand=HP" />
      <Carousel slides={launchSlides} height={{ base: "170px", md: "220px" }} />
      <ProductRail title="Televisions" query={{ category: "TV" }} viewAllTo="/televisions" />
      <ProductRail title="Audio" query={{ category: "Audio" }} viewAllTo="/audio" />
      <ProductRail title="Home appliances" query={{ category: "HomeAppliances" }} viewAllTo="/homeappliances" />

      {recent.length > 0 && (
        <Section title="Recently viewed">
          <SimpleGrid columns={{ base: 2, md: 4 }} spacing={4}>
            {recent.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} showCompare={false} />)}
          </SimpleGrid>
        </Section>
      )}
    </VStack>
  );
}
