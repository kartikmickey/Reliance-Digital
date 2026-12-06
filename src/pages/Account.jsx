import React, { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Avatar, Badge, Box, Button, Flex, FormControl, FormErrorMessage, FormLabel, Heading, HStack, Input, SimpleGrid, Stack, Text, Textarea, useToast,
} from "@chakra-ui/react";
import { useAuth } from "../context/AuthContext";
import { addAddress, getAddresses, removeAddress } from "../services/userData";
import { addressValidators } from "../utils/validators";

const empty = { name: "", phone: "", pincode: "", city: "", address: "" };

export default function Account() {
  const { user, isAdmin, logout, mode } = useAuth();
  const toast = useToast();
  const [list, setList] = useState(null);
  const [form, setForm] = useState({ ...empty, name: user.name });
  const [touched, setTouched] = useState({});
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    getAddresses(user.uid).then((l) => live && setList(l)).catch(() => live && setList([]));
    return () => { live = false; };
  }, [user.uid]);

  const errors = Object.fromEntries(Object.entries(addressValidators).map(([k, fn]) => [k, fn(form[k])]));
  const valid = Object.values(errors).every((e) => !e);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    if (!valid) return setTouched({ name: 1, phone: 1, pincode: 1, city: 1, address: 1 });
    setBusy(true);
    try {
      setList(await addAddress(user.uid, form));
      setForm({ ...empty, name: user.name });
      setTouched({});
      setAdding(false);
      toast({ title: "Address saved", status: "success", duration: 2000 });
    } catch (e) {
      toast({ title: "Couldn't save address", description: e.message, status: "error" });
    }
    setBusy(false);
  };
  const remove = async (id) => {
    try { setList(await removeAddress(user.uid, id)); } catch (e) { toast({ title: e.message, status: "error" }); }
  };

  const field = (k, label, props = {}) => (
    <FormControl isInvalid={Boolean(touched[k] && errors[k])}>
      <FormLabel fontSize="sm">{label}</FormLabel>
      {k === "address" ? <Textarea rows={2} value={form[k]} onChange={set(k)} onBlur={() => setTouched((t) => ({ ...t, [k]: 1 }))} />
        : <Input value={form[k]} onChange={set(k)} onBlur={() => setTouched((t) => ({ ...t, [k]: 1 }))} {...props} />}
      <FormErrorMessage>{errors[k]}</FormErrorMessage>
    </FormControl>
  );

  return (
    <Box maxW="900px" mx="auto" px={{ base: 3, md: 6 }} py={6}>
      <Heading size="lg" mb={5}>My account</Heading>
      <Stack spacing={6}>
        <Flex bg="cardBg" borderWidth="1px" borderRadius="xl" p={5} gap={4} align="center" wrap="wrap">
          <Avatar name={user.name} bg="brand.500" color="white" size="lg" />
          <Box flex={1} minW="200px">
            <HStack><Text fontWeight={800} fontSize="lg">{user.name}</Text>{isAdmin && <Badge colorScheme="purple">Admin</Badge>}</HStack>
            <Text color="muted" fontSize="sm">{user.email}</Text>
            {mode === "demo" && <Text fontSize="xs" color="muted">Demo mode: stored only in this browser.</Text>}
          </Box>
          <HStack wrap="wrap">
            <Button as={RouterLink} to="/orders" variant="outline" size="sm">My orders</Button>
            <Button as={RouterLink} to="/wishlist" variant="outline" size="sm">Wishlist</Button>
            {isAdmin && <Button as={RouterLink} to="/admin" variant="navy" size="sm">Admin dashboard</Button>}
            <Button size="sm" variant="ghost" onClick={logout}>Sign out</Button>
          </HStack>
        </Flex>

        <Box bg="cardBg" borderWidth="1px" borderRadius="xl" p={5}>
          <Flex justify="space-between" align="center" mb={4}>
            <Heading size="sm">Saved addresses {list && `(${list.length}/5)`}</Heading>
            {!adding && <Button size="sm" variant="brand" onClick={() => setAdding(true)} isDisabled={list?.length >= 5}>+ Add address</Button>}
          </Flex>
          {list && !list.length && !adding && <Text color="muted" fontSize="sm">No saved addresses yet. Add one here or save one while checking out.</Text>}
          <Stack spacing={3}>
            {list?.map((a) => (
              <Flex key={a.id} borderWidth="1px" borderRadius="lg" p={3} gap={3} align="start">
                <Box flex={1} fontSize="sm">
                  <Text fontWeight={700}>{a.name} · {a.phone}</Text>
                  <Text color="muted">{a.address}, {a.city} - {a.pincode}</Text>
                </Box>
                <Button size="xs" variant="ghost" colorScheme="red" onClick={() => remove(a.id)}>Remove</Button>
              </Flex>
            ))}
          </Stack>
          {adding && (
            <Box mt={4} borderTopWidth="1px" pt={4}>
              <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={4}>
                {field("name", "Full name")}
                {field("phone", "Mobile number", { inputMode: "numeric", maxLength: 10 })}
                {field("pincode", "Pincode", { inputMode: "numeric", maxLength: 6 })}
                {field("city", "City")}
                <Box gridColumn={{ sm: "span 2" }}>{field("address", "Address")}</Box>
              </SimpleGrid>
              <HStack mt={4}>
                <Button variant="brand" onClick={save} isLoading={busy}>Save address</Button>
                <Button variant="ghost" onClick={() => { setAdding(false); setTouched({}); }}>Cancel</Button>
              </HStack>
            </Box>
          )}
        </Box>
      </Stack>
    </Box>
  );
}
