import React from "react";
import { useNavigate } from "react-router-dom";
import { Button, Flex, Text } from "@chakra-ui/react";
import { useShop } from "../context/ShopContext";

export default function CompareBar() {
  const { compare, clearCompare } = useShop();
  const navigate = useNavigate();
  if (compare.length === 0) return null;
  return (
    <Flex position="fixed" bottom={{ base: 20, md: 4 }} left="50%" transform="translateX(-50%)" zIndex={20}
          bg="navy.500" color="white" px={4} py={2} borderRadius="full" shadow="xl" align="center" gap={3}>
      <Text fontSize="sm" fontWeight={600}>{compare.length} selected</Text>
      <Button size="sm" variant="brand" isDisabled={compare.length < 2} onClick={() => navigate("/compare")}>Compare</Button>
      <Button size="sm" variant="ghost" _hover={{ bg: "whiteAlpha.300" }} onClick={clearCompare}>Clear</Button>
    </Flex>
  );
}
