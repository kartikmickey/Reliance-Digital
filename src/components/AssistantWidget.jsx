import React, { useEffect, useRef, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Badge, Box, Button, CloseButton, Flex, HStack, IconButton, Image, Input, Spinner, Text, VStack, Wrap } from "@chakra-ui/react";
import { FiSend, FiZap } from "react-icons/fi";
import { askAssistant } from "../services/assistant";
import { formatINR, shortName } from "../utils/format";

const SUGGESTIONS = [
  "Best laptop under 50000 for students",
  "Samsung phone under 20k",
  "Good TV for family under 40000",
  "Cheapest air conditioner",
];

export default function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState([
    { role: "assistant", content: "Hi! I'm your shopping assistant. Tell me what you need and your budget, and I'll find the best match." },
  ]);
  const end = useRef(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, open]);

  const send = async (text) => {
    const content = (text ?? input).trim();
    if (!content || busy) return;
    setInput("");
    const history = [...msgs, { role: "user", content }];
    setMsgs(history);
    setBusy(true);
    try {
      // The API requires the conversation to start with a user turn: skip the greeting.
      const convo = history.slice(1).map(({ role, content }) => ({ role, content }));
      const { reply, products, source } = await askAssistant(convo);
      setMsgs([...history, { role: "assistant", content: reply, products, source }]);
    } catch {
      setMsgs([...history, { role: "assistant", content: "Sorry, I couldn't reach the catalogue right now. Please try again." }]);
    } finally {
      setBusy(false);
    }
  };

  if (!open)
    return (
      <Button variant="navy" leftIcon={<FiZap />} onClick={() => setOpen(true)} position="fixed"
              bottom={{ base: 4, md: 6 }} right={{ base: 4, md: 6 }} zIndex={30} borderRadius="full" shadow="xl" size="lg">
        Ask AI
      </Button>
    );

  return (
    <Flex direction="column" position="fixed" zIndex={40} bg="cardBg" shadow="2xl" borderWidth="1px"
          bottom={{ base: 0, md: 6 }} right={{ base: 0, md: 6 }}
          w={{ base: "100%", md: "400px" }} h={{ base: "80vh", md: "560px" }}
          borderRadius={{ base: "xl xl 0 0", md: "xl" }} overflow="hidden" role="dialog" aria-label="AI shopping assistant">
      <Flex bg="navy.500" color="white" px={4} py={3} align="center" justify="space-between">
        <HStack><FiZap /><Text fontWeight={700}>Shopping Assistant</Text></HStack>
        <CloseButton onClick={() => setOpen(false)} aria-label="Close assistant" />
      </Flex>
      <VStack flex={1} overflowY="auto" p={3} spacing={3} align="stretch">
        {msgs.map((m, i) => (
          <Box key={i} alignSelf={m.role === "user" ? "flex-end" : "flex-start"} maxW="92%">
            <Box bg={m.role === "user" ? "brand.500" : "blackAlpha.100"} _dark={m.role === "user" ? {} : { bg: "whiteAlpha.200" }}
                 color={m.role === "user" ? "white" : undefined} px={3} py={2} borderRadius="lg" fontSize="sm">
              {m.content}
            </Box>
            {m.products?.length > 0 && (
              <VStack mt={2} spacing={2} align="stretch">
                {m.products.map((p) => (
                  <Flex key={p.id} as={RouterLink} to={`/products/${p.id}`} onClick={() => setOpen(false)}
                        borderWidth="1px" borderRadius="lg" p={2} gap={3} align="center" bg="cardBg" _hover={{ shadow: "md" }}>
                    <Image src={p.img} alt="" boxSize="48px" objectFit="contain" bg="white" />
                    <Box minW={0}>
                      <Text fontSize="xs" noOfLines={2} fontWeight={600}>{shortName(p.name)}</Text>
                      <Text fontSize="sm" fontWeight={800} color="navy.500" _dark={{ color: "blue.200" }}>{formatINR(p.price)}</Text>
                    </Box>
                  </Flex>
                ))}
              </VStack>
            )}
            {m.source && (
              <Badge mt={1} fontSize="2xs" colorScheme={m.source === "ai" ? "purple" : "gray"}>
                {m.source === "ai" ? "Powered by Gemini" : "Smart search (offline mode)"}
              </Badge>
            )}
          </Box>
        ))}
        {busy && <HStack alignSelf="flex-start"><Spinner size="sm" /><Text fontSize="sm" color="muted">Thinking…</Text></HStack>}
        {msgs.length === 1 && (
          <Wrap>
            {SUGGESTIONS.map((s) => (
              <Button key={s} size="xs" variant="outline" whiteSpace="normal" h="auto" py={1.5} textAlign="left" onClick={() => send(s)}>{s}</Button>
            ))}
          </Wrap>
        )}
        <div ref={end} />
      </VStack>
      <HStack p={3} borderTopWidth="1px" as="form" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="e.g. phone under 15000" size="sm" aria-label="Message" />
        <IconButton type="submit" aria-label="Send" icon={<FiSend />} size="sm" variant="brand" isDisabled={busy || !input.trim()} />
      </HStack>
    </Flex>
  );
}
