import React, { useState } from "react";
import { Link as RouterLink, NavLink, useNavigate, useSearchParams } from "react-router-dom";
import {
  Avatar, Badge, Box, Button, Drawer, DrawerBody, DrawerContent, DrawerHeader, DrawerOverlay, Flex, HStack,
  IconButton, Input, InputGroup, InputRightElement, Menu, MenuButton, MenuDivider, MenuItem, MenuList,
  Text, VStack, useColorMode, useDisclosure,
} from "@chakra-ui/react";
import { HamburgerIcon, MoonIcon, SearchIcon, SunIcon } from "@chakra-ui/icons";
import { FiHeart, FiShoppingCart, FiUser } from "react-icons/fi";
import { useShop } from "../context/ShopContext";
import { useAuth } from "../context/AuthContext";
import { BRAND } from "../brand";
import Logo from "./Logo";

export const CATEGORIES = [
  { label: "Mobiles", to: "/mobile" },
  { label: "Televisions", to: "/televisions" },
  { label: "Laptops", to: "/laptops" },
  { label: "Audio", to: "/audio" },
  { label: "Home Appliances", to: "/homeappliances" },
  { label: "All Products", to: "/products" },
];

function SearchBox({ onDone, ...rest }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const submit = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : "/products");
    onDone?.();
  };
  return (
    <Box as="form" onSubmit={submit} role="search" {...rest}>
      <InputGroup>
        <Input value={q} onChange={(e) => setQ(e.target.value)} bg="white" color="gray.800" borderRadius="full"
               placeholder="Search for laptops, phones, TVs…" aria-label="Search products" border="none" />
        <InputRightElement>
          <IconButton type="submit" aria-label="Search" icon={<SearchIcon />} variant="ghost" color="navy.500" isRound size="sm" />
        </InputRightElement>
      </InputGroup>
    </Box>
  );
}

const Count = ({ n }) =>
  n > 0 ? (
    <Badge position="absolute" top="-2px" right="-2px" bg="white" color="brand.500" borderRadius="full" fontSize="2xs" minW={4} textAlign="center">{n}</Badge>
  ) : null;

export default function Navbar() {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { colorMode, toggleColorMode } = useColorMode();
  const { totals, wishlist } = useShop();
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const iconProps = { variant: "ghost", color: "white", _hover: { bg: "whiteAlpha.300" }, position: "relative", isRound: true };

  return (
    <Box as="header" position="sticky" top={0} zIndex={30} bg="brand.500" color="white" shadow="md">
      <Flex maxW="1400px" mx="auto" px={{ base: 3, md: 6 }} py={2.5} align="center" gap={{ base: 1, md: 4 }}>
        <IconButton display={{ base: "inline-flex", lg: "none" }} aria-label="Open menu" icon={<HamburgerIcon boxSize={5} />} onClick={onOpen} {...iconProps} />
        <Logo as={RouterLink} to="/" size={{ base: "lg", md: "xl" }} mr={2} aria-label={`${BRAND.name} home`} />
        <SearchBox display={{ base: "none", md: "block" }} flex={1} maxW="640px" mx="auto" />
        <Box flex={{ base: 1, md: 0 }} />
        <HStack spacing={0.5}>
          <IconButton aria-label="Toggle dark mode" icon={colorMode === "light" ? <MoonIcon /> : <SunIcon />} onClick={toggleColorMode} {...iconProps} />
          <IconButton as={RouterLink} to="/wishlist" aria-label="Wishlist" icon={<><FiHeart size={20} /><Count n={wishlist.length} /></>} {...iconProps} />
          <IconButton as={RouterLink} to="/cart" aria-label={`Cart, ${totals.count} items`} icon={<><FiShoppingCart size={20} /><Count n={totals.count} /></>} {...iconProps} />
          {user ? (
            <Menu>
              <MenuButton as={IconButton} aria-label="Account" icon={<Avatar size="xs" name={user.name} bg="navy.500" color="white" />} {...iconProps} />
              <MenuList color="gray.800" _dark={{ color: "white" }}>
                <Box px={3} py={1}><Text fontWeight={700}>{user.name}</Text><Text fontSize="xs" color="muted">{user.email}</Text></Box>
                <MenuDivider />
                {isAdmin && <MenuItem onClick={() => navigate("/admin")}>Admin dashboard</MenuItem>}
                <MenuItem onClick={() => navigate("/account")}>My account</MenuItem>
                <MenuItem onClick={() => navigate("/orders")}>My orders</MenuItem>
                <MenuItem onClick={() => navigate("/wishlist")}>Wishlist</MenuItem>
                <MenuItem onClick={logout}>Sign out</MenuItem>
              </MenuList>
            </Menu>
          ) : (
            <Button as={RouterLink} to="/login" size="sm" ml={1} variant="navy" leftIcon={<FiUser />} display={{ base: "none", sm: "inline-flex" }}>Login</Button>
          )}
        </HStack>
      </Flex>

      <SearchBox display={{ base: "block", md: "none" }} px={3} pb={2.5} />

      <Box bg="navy.500" display={{ base: "none", lg: "block" }}>
        <HStack maxW="1400px" mx="auto" px={6} spacing={1}>
          {CATEGORIES.map((c) => (
            <NavLink key={c.to} to={c.to} style={({ isActive }) => ({
              padding: "10px 14px", fontSize: "14px", fontWeight: 600,
              borderBottom: `3px solid ${isActive ? "white" : "transparent"}`,
            })}>
              {c.label}
            </NavLink>
          ))}
        </HStack>
      </Box>

      <Drawer isOpen={isOpen} onClose={onClose} placement="left">
        <DrawerOverlay />
        <DrawerContent>
          <DrawerHeader bg="brand.500" color="white">{BRAND.name}</DrawerHeader>
          <DrawerBody p={0}>
            <VStack align="stretch" spacing={0}>
              {CATEGORIES.map((c) => (
                <Box key={c.to} as={RouterLink} to={c.to} onClick={onClose} px={5} py={3.5} borderBottomWidth="1px" fontWeight={600}>{c.label}</Box>
              ))}
              {!user && <Box as={RouterLink} to="/login" onClick={onClose} px={5} py={3.5} color="brand.500" fontWeight={700}>Login / Sign up</Box>}
            </VStack>
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </Box>
  );
}
