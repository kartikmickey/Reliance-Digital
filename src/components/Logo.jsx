import React from "react";
import { Box, Flex } from "@chakra-ui/react";
import { FiZap } from "react-icons/fi";
import { BRAND } from "../brand";

export default function Logo({ size = "xl", ...rest }) {
  return (
    <Flex align="center" gap={1.5} fontWeight={800} fontSize={size} letterSpacing="tight" whiteSpace="nowrap" {...rest}>
      <Flex align="center" justify="center" bg="accent.500" color="navy.500" borderRadius="lg" boxSize="1.5em" fontSize="0.85em">
        <FiZap strokeWidth={3} />
      </Flex>
      <Box>{BRAND.first}<Box as="span" fontWeight={400}>{BRAND.second}</Box></Box>
    </Flex>
  );
}
