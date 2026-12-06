import React, { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Heading, HStack, IconButton, Text, VStack } from "@chakra-ui/react";
import { ChevronLeftIcon, ChevronRightIcon } from "@chakra-ui/icons";

// Dependency-free autoplay promo carousel (CSS transform, pauses on hover/focus).
export default function Carousel({ slides, interval = 5500, height = { base: "200px", md: "300px" } }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;
  useEffect(() => {
    if (paused || n < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), interval);
    return () => clearInterval(t);
  }, [paused, n, interval]);
  const go = (d) => setI((x) => (x + d + n) % n);

  return (
    <Box
      position="relative" overflow="hidden" borderRadius={{ base: "none", md: "xl" }}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      role="region" aria-roledescription="carousel" aria-label="Featured offers"
    >
      <Box display="flex" transform={`translateX(-${i * 100}%)`} transition="transform .6s ease">
        {slides.map((s, idx) => (
          <Box key={s.title} flex="0 0 100%" h={height} aria-hidden={idx !== i}
               bgGradient={`linear(to-br, ${s.from}, ${s.to2})`} color="white"
               px={{ base: 6, md: 16 }} display="flex" alignItems="center">
            <VStack align="start" spacing={{ base: 2, md: 3 }} maxW="560px">
              <Text fontSize="xs" fontWeight={700} letterSpacing="widest" textTransform="uppercase" opacity={0.8}>{s.eyebrow}</Text>
              <Heading size={{ base: "md", md: "2xl" }} lineHeight="short">{s.title}</Heading>
              <Text fontSize={{ base: "sm", md: "lg" }} opacity={0.9} noOfLines={2}>{s.sub}</Text>
              <Button as={RouterLink} to={s.to} tabIndex={idx === i ? 0 : -1} bg="white" color="gray.900" size={{ base: "sm", md: "md" }} _hover={{ bg: "gray.100" }}>{s.cta}</Button>
            </VStack>
          </Box>
        ))}
      </Box>
      {n > 1 && (
        <>
          <IconButton aria-label="Previous slide" icon={<ChevronLeftIcon boxSize={6} />} onClick={() => go(-1)}
            position="absolute" left={3} top="50%" transform="translateY(-50%)" isRound size="sm"
            display={{ base: "none", md: "inline-flex" }} bg="whiteAlpha.900" color="gray.800" />
          <IconButton aria-label="Next slide" icon={<ChevronRightIcon boxSize={6} />} onClick={() => go(1)}
            position="absolute" right={3} top="50%" transform="translateY(-50%)" isRound size="sm"
            display={{ base: "none", md: "inline-flex" }} bg="whiteAlpha.900" color="gray.800" />
          <HStack position="absolute" bottom={3} left="50%" transform="translateX(-50%)" spacing={1.5}>
            {slides.map((s, idx) => (
              <Box key={s.title} as="button" aria-label={`Go to slide ${idx + 1}`} onClick={() => setI(idx)}
                   w={idx === i ? 5 : 2} h={2} borderRadius="full" transition="all .2s"
                   bg={idx === i ? "white" : "whiteAlpha.600"} />
            ))}
          </HStack>
        </>
      )}
    </Box>
  );
}
