import React, { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Box, Button, Checkbox, Flex, FormControl, FormErrorMessage, FormLabel, Heading, Input, Radio, RadioGroup, SimpleGrid, Stack, Text, Textarea } from "@chakra-ui/react";
import { useShop } from "../context/ShopContext";
import { useAuth } from "../context/AuthContext";
import { Summary } from "./Cart";
import { addressValidators } from "../utils/validators";
import { saveOrder } from "../services/orders";
import { addAddress, getAddresses, removeAddress } from "../services/userData";
import { useToast } from "@chakra-ui/react";
import { validateCoupon } from "../services/coupons";
import { cloudEnabled } from "../services/userData";

const validators = addressValidators;

export default function Checkout() {
  const { cart, totals: base, clearCart } = useShop();
  const [coupon, setCoupon] = useState(null);
  const [code, setCode] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);
  // Re-validate if the cart changes under an applied coupon.
  const totals = coupon
    ? { ...base, coupon, total: Math.max(0, base.subtotal - Math.min(coupon.amount, base.subtotal) + base.delivery) }
    : base;
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: user?.name || "", phone: "", pincode: "", city: "", address: "" });
  const [touched, setTouched] = useState({});
  const [payment, setPayment] = useState("upi");
  const [placing, setPlacing] = useState(false);
  const toast = useToast();
  const [saved, setSaved] = useState([]);
  const [selected, setSelected] = useState("new"); // saved address id, or "new"
  const [saveIt, setSaveIt] = useState(true);

  useEffect(() => {
    let live = true;
    getAddresses(user.uid)
      .then((list) => {
        if (!live) return;
        setSaved(list);
        if (list.length) setSelected(list[0].id);
      })
      .catch(() => {});
    return () => { live = false; };
  }, [user.uid]);

  if (!cart.length && !placing) return <Navigate to="/cart" replace />;
  const errors = Object.fromEntries(Object.entries(validators).map(([k, fn]) => [k, fn(form[k])]));
  const valid = Object.values(errors).every((e) => !e);

  const applyCoupon = async () => {
    setCouponBusy(true);
    try {
      setCoupon(await validateCoupon(code, base.subtotal));
      toast({ title: "Coupon applied", status: "success", duration: 2000 });
    } catch (e) {
      setCoupon(null);
      toast({ title: e.message, status: "warning" });
    }
    setCouponBusy(false);
  };

  const usingSaved = selected !== "new";
  const chosen = usingSaved ? saved.find((a) => a.id === selected) : form;

  const place = async () => {
    if (!usingSaved && !valid) return setTouched({ name: 1, phone: 1, pincode: 1, city: 1, address: 1 });
    setPlacing(true);
    try {
      // Payment is simulated - no real card details are collected or sent anywhere.
      await new Promise((r) => setTimeout(r, 1000));
      const { id: _drop, ...address } = chosen;
      const order = await saveOrder({ uid: user.uid, items: cart, totals, address, payment, coupon });
      if (!usingSaved && saveIt) addAddress(user.uid, address).catch(() => {});
      clearCart();
      navigate(`/order-success/${order.id}`, { replace: true });
    } catch (e) {
      setPlacing(false);
      toast({ title: "Couldn't place your order", description: e.message, status: "error" });
    }
  };

  const removeSaved = async (id) => {
    const list = await removeAddress(user.uid, id);
    setSaved(list);
    if (selected === id) setSelected(list[0]?.id || "new");
  };

  // Rendered via a function (not a nested component) so inputs keep focus while typing.
  const field = (k, label, props = {}) => (
    <FormControl isInvalid={Boolean(touched[k] && errors[k])} isRequired>
      <FormLabel fontSize="sm">{label}</FormLabel>
      {k === "address" ? (
        <Textarea rows={3} value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} onBlur={() => setTouched((t) => ({ ...t, [k]: true }))} {...props} />
      ) : (
        <Input value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} onBlur={() => setTouched((t) => ({ ...t, [k]: true }))} {...props} />
      )}
      <FormErrorMessage>{errors[k]}</FormErrorMessage>
    </FormControl>
  );

  return (
    <Box maxW="1100px" mx="auto" px={{ base: 3, md: 6 }} py={6}>
      <Heading size="lg" mb={5}>Checkout</Heading>
      <SimpleGrid columns={{ base: 1, lg: 3 }} spacing={6} alignItems="start">
        <Stack gridColumn={{ lg: "span 2" }} spacing={6}>
          <Box bg="cardBg" borderWidth="1px" borderRadius="xl" p={5}>
            <Heading size="sm" mb={4}>Delivery address</Heading>
            {saved.length > 0 && (
              <RadioGroup value={selected} onChange={setSelected} mb={4}>
                <Stack>
                  {saved.map((a) => (
                    <Flex key={a.id} borderWidth="1px" borderRadius="lg" p={3} gap={3} align="start" borderColor={selected === a.id ? "brand.500" : undefined}>
                      <Radio value={a.id} mt={1} />
                      <Box flex={1} fontSize="sm">
                        <Text fontWeight={700}>{a.name} · {a.phone}</Text>
                        <Text color="muted">{a.address}, {a.city} - {a.pincode}</Text>
                      </Box>
                      <Button size="xs" variant="ghost" onClick={() => removeSaved(a.id)}>Remove</Button>
                    </Flex>
                  ))}
                  <Flex borderWidth="1px" borderRadius="lg" p={3} gap={3} borderColor={selected === "new" ? "brand.500" : undefined}>
                    <Radio value="new">Use a new address</Radio>
                  </Flex>
                </Stack>
              </RadioGroup>
            )}
            {!usingSaved && (<>
            <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={4}>
              {field("name", "Full name", { autoComplete: "name" })}
              {field("phone", "Mobile number", { inputMode: "numeric", maxLength: 10, autoComplete: "tel" })}
              {field("pincode", "Pincode", { inputMode: "numeric", maxLength: 6, autoComplete: "postal-code" })}
              {field("city", "City", { autoComplete: "address-level2" })}
              <Box gridColumn={{ sm: "span 2" }}>{field("address", "Address", { autoComplete: "street-address" })}</Box>
            </SimpleGrid>
            <Checkbox mt={4} isChecked={saveIt} onChange={(e) => setSaveIt(e.target.checked)}>Save this address to my account</Checkbox>
            </>)}
          </Box>
          <Box bg="cardBg" borderWidth="1px" borderRadius="xl" p={5}>
            <Heading size="sm" mb={4}>Payment method</Heading>
            <RadioGroup value={payment} onChange={setPayment}>
              <Stack>
                <Radio value="upi">UPI</Radio>
                <Radio value="card">Credit / debit card</Radio>
                <Radio value="cod">Cash on delivery</Radio>
              </Stack>
            </RadioGroup>
            <Text mt={3} fontSize="xs" color="muted">Demo store: no real payment is processed and no card details are collected.</Text>
          </Box>
        </Stack>
        <Summary totals={totals}>
          {cloudEnabled && (
            <Box mt={4}>
              <Flex gap={2}>
                <Input size="sm" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
                <Button size="sm" onClick={applyCoupon} isLoading={couponBusy}>Apply</Button>
              </Flex>
              {coupon && <Text mt={1} fontSize="xs" color="green.500">{coupon.code}: {coupon.label} applied</Text>}
            </Box>
          )}
          <Button mt={5} w="100%" size="lg" variant="brand" onClick={place} isLoading={placing} loadingText="Placing order">Place order</Button>
        </Summary>
      </SimpleGrid>
    </Box>
  );
}
