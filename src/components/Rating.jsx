import React from "react";
import { HStack, Text } from "@chakra-ui/react";
import { StarIcon } from "@chakra-ui/icons";

// Only renders real review data; with no reviews it renders nothing.
export default function Rating({ rating, count, size = 3 }) {
  if (!count) return null;
  const r = Math.round(rating * 10) / 10;
  return (
    <HStack spacing={1} aria-label={`Rated ${r} out of 5`}>
      <HStack spacing={0.5}>
        {[1, 2, 3, 4, 5].map((i) => (
          <StarIcon key={i} boxSize={size} color={i <= Math.round(r) ? "orange.400" : "gray.300"} />
        ))}
      </HStack>
      <Text fontSize="xs" color="muted">{r} ({count})</Text>
    </HStack>
  );
}
