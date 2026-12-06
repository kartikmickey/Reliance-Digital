import React, { useState } from "react";
import {
  Alert, AlertIcon, Badge, Box, Button, Checkbox, Flex, FormControl, FormLabel, Heading, HStack, Image, Input, Modal,
  ModalBody, ModalCloseButton, ModalContent, ModalFooter, ModalHeader, ModalOverlay, NumberInput, NumberInputField,
  Select, SimpleGrid, Skeleton, Stack, Stat, StatLabel, StatNumber, Tab, TabList, TabPanel, TabPanels, Table,
  TableContainer, Tbody, Td, Text, Textarea, Th, Thead, Tr, Tabs, useToast,
} from "@chakra-ui/react";
import useAsync from "../hooks/useAsync";
import { uploadEnabled, uploadImage } from "../services/upload";
import {
  deleteCoupon, deleteProduct, listAllOrders, listAllProducts, listCoupons, saveCoupon, saveProduct, seedCatalog, setOrderStatus,
} from "../services/admin";
import { formatINR, shortName } from "../utils/format";

const STATUSES = ["confirmed", "packed", "shipped", "delivered", "cancelled"];
const CATEGORIES = ["Mobile", "TV", "Laptop", "Audio", "HomeAppliances"];
const statusColor = { confirmed: "blue", packed: "purple", shipped: "orange", delivered: "green", cancelled: "red" };

const useToastError = () => {
  const toast = useToast();
  return (e) => toast({ title: "Something went wrong", description: e.message, status: "error" });
};

/* ---------------- Dashboard ---------------- */
function Dashboard() {
  const { data, loading, error } = useAsync(async () => {
    const [orders, products] = await Promise.all([listAllOrders(), listAllProducts()]);
    return { orders, products };
  }, []);
  if (error) return <Alert status="error"><AlertIcon />{error.message}</Alert>;
  if (loading) return <SimpleGrid columns={{ base: 2, md: 4 }} spacing={4}>{[1, 2, 3, 4].map((i) => <Skeleton key={i} h="90px" borderRadius="xl" />)}</SimpleGrid>;
  const { orders, products } = data;
  const live = orders.filter((o) => o.status !== "cancelled");
  const revenue = live.reduce((s, o) => s + (o.totals?.total || 0), 0);
  const low = products.filter((p) => p.stock <= 5);
  const sold = {};
  live.forEach((o) => o.items.forEach((i) => { sold[i.name] = (sold[i.name] || 0) + i.qty; }));
  const top = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const cards = [["Orders", orders.length], ["Revenue", formatINR(revenue)], ["Products", products.length], ["Low stock (≤5)", low.length]];
  return (
    <Stack spacing={6}>
      <SimpleGrid columns={{ base: 2, md: 4 }} spacing={4}>
        {cards.map(([l, v]) => (
          <Stat key={l} bg="cardBg" borderWidth="1px" borderRadius="xl" p={4}><StatLabel color="muted">{l}</StatLabel><StatNumber>{v}</StatNumber></Stat>
        ))}
      </SimpleGrid>
      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
        <Box bg="cardBg" borderWidth="1px" borderRadius="xl" p={4}>
          <Heading size="sm" mb={3}>Orders by status</Heading>
          {STATUSES.map((s) => (
            <Flex key={s} justify="space-between" py={1}><Badge colorScheme={statusColor[s]}>{s}</Badge><Text fontWeight={700}>{orders.filter((o) => o.status === s).length}</Text></Flex>
          ))}
        </Box>
        <Box bg="cardBg" borderWidth="1px" borderRadius="xl" p={4}>
          <Heading size="sm" mb={3}>Best sellers</Heading>
          {top.length ? top.map(([n, q]) => <Flex key={n} justify="space-between" py={1} gap={3}><Text noOfLines={1} fontSize="sm">{shortName(n)}</Text><Text fontWeight={700}>{q}</Text></Flex>) : <Text color="muted" fontSize="sm">No orders yet.</Text>}
          {low.length > 0 && <><Heading size="sm" mt={5} mb={2}>Needs restocking</Heading>{low.slice(0, 5).map((p) => <Flex key={p.id} justify="space-between" fontSize="sm" py={1} gap={3}><Text noOfLines={1}>{shortName(p.name)}</Text><Text color="red.500" fontWeight={700}>{p.stock}</Text></Flex>)}</>}
        </Box>
      </SimpleGrid>
    </Stack>
  );
}

/* ---------------- Image field: paste a URL or upload a file ---------------- */
function ImageInput({ value, onChange, onRemove, placeholder = "Paste an image URL or upload" }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try { onChange(await uploadImage(file)); }
    catch (err) { toast({ title: "Upload failed", description: err.message, status: "error" }); }
    setBusy(false);
  };
  return (
    <HStack>
      {value.trim() && <Image src={value} alt="" boxSize="36px" objectFit="contain" bg="white" borderRadius="md" borderWidth="1px" />}
      <Input size="sm" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {uploadEnabled && (
        <Button as="label" size="sm" variant="outline" cursor="pointer" isLoading={busy} flexShrink={0}>
          Upload<input type="file" accept="image/*" hidden onChange={pick} />
        </Button>
      )}
      {onRemove && <Button size="sm" variant="ghost" colorScheme="red" aria-label="Remove image" onClick={onRemove}>✕</Button>}
    </HStack>
  );
}

/* ---------------- Products ---------------- */
const blank = { name: "", brand: "", category: "Laptop", price: "", mrp: "", stock: 10, img: "", images: [], description: "", keyfeatures: "", specs: "", warranty: 1, emi: 0, active: true };
const toForm = (p) => ({
  ...blank, ...p,
  images: (p.images || []).filter((u) => u !== p.img),
  keyfeatures: (p.keyfeatures || []).join("\n"),
  specs: Object.entries(p.specs || {}).map(([k, v]) => `${k}: ${v}`).join("\n"),
});
const fromForm = (f) => ({
  ...f,
  images: f.images.map((x) => x.trim()).filter(Boolean),
  keyfeatures: f.keyfeatures.split("\n").map((x) => x.trim()).filter(Boolean),
  specs: Object.fromEntries(f.specs.split("\n").filter((l) => l.includes(":")).map((l) => { const i = l.indexOf(":"); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })),
});

function ProductForm({ product, onClose, onSaved }) {
  const [f, setF] = useState(toForm(product));
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));
  const valid = f.name.trim() && f.brand.trim() && f.img.trim() && Number(f.price) > 0;
  const submit = async () => {
    setBusy(true);
    try {
      await saveProduct(fromForm(f));
      toast({ title: "Product saved", status: "success", duration: 2000 });
      onSaved();
    } catch (e) {
      toast({ title: "Couldn't save", description: e.message, status: "error" });
      setBusy(false);
    }
  };
  const price = Number(f.price) || 0;
  const mrpN = Number(f.mrp) || 0;
  const pct = mrpN > price && price > 0 ? Math.round(((mrpN - price) / mrpN) * 100) : 0;
  const discountNote = !price ? null : pct > 0 ? (
    <Alert status="success" borderRadius="md" py={2} fontSize="sm"><AlertIcon />{pct}% off. Customers save {formatINR(mrpN - price)}.</Alert>
  ) : (
    <Alert status="warning" borderRadius="md" py={2} fontSize="sm"><AlertIcon />
      {mrpN && mrpN < price ? "MRP is lower than the selling price, so no discount will show." : "No discount will show. Enter an MRP higher than the selling price to display a discount badge."}
    </Alert>
  );
  const num = (k, label) => (
    <FormControl><FormLabel fontSize="sm">{label}</FormLabel>
      <NumberInput min={0} value={f[k]} onChange={(v) => setF((x) => ({ ...x, [k]: v }))}><NumberInputField /></NumberInput></FormControl>
  );
  return (
    <Modal isOpen onClose={onClose} size="3xl" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{product.id ? "Edit product" : "Add product"}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Stack spacing={4}>
            <FormControl isRequired><FormLabel fontSize="sm">Name</FormLabel><Input value={f.name} onChange={set("name")} /></FormControl>
            <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={4}>
              <FormControl isRequired><FormLabel fontSize="sm">Brand</FormLabel><Input value={f.brand} onChange={set("brand")} /></FormControl>
              <FormControl><FormLabel fontSize="sm">Category</FormLabel>
                <Select value={f.category} onChange={set("category")}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></FormControl>
              {num("price", "Selling price (₹)")}{num("mrp", "MRP / original price (₹)")}{num("stock", "Stock")}{num("warranty", "Warranty (years)")}
            </SimpleGrid>
            {discountNote}
            <FormControl isRequired><FormLabel fontSize="sm">Main image</FormLabel><ImageInput value={f.img} onChange={(v) => setF((x) => ({ ...x, img: v }))} />{!uploadEnabled && <Text fontSize="xs" color="muted" mt={1}>Paste a URL, or a path like /images/products/phone.jpg for a file in the repo. Set the Cloudinary env vars to enable uploads.</Text>}</FormControl>
            <FormControl>
              <FormLabel fontSize="sm">Extra images</FormLabel>
              <Stack spacing={2}>
                {f.images.map((url, i) => (
                  <ImageInput key={i} value={url}
                    onChange={(v) => setF((x) => ({ ...x, images: x.images.map((u, j) => (j === i ? v : u)) }))}
                    onRemove={() => setF((x) => ({ ...x, images: x.images.filter((_, j) => j !== i) }))} />
                ))}
                <Button size="sm" variant="outline" w="fit-content" isDisabled={f.images.length >= 8} onClick={() => setF((x) => ({ ...x, images: [...x.images, ""] }))}>+ Add image</Button>
              </Stack>
            </FormControl>
            <FormControl><FormLabel fontSize="sm">Description</FormLabel><Textarea rows={3} value={f.description} onChange={set("description")} /></FormControl>
            <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={4}>
              <FormControl><FormLabel fontSize="sm">Key features (one per line)</FormLabel><Textarea rows={5} value={f.keyfeatures} onChange={set("keyfeatures")} /></FormControl>
              <FormControl><FormLabel fontSize="sm">Specs (one per line, "Name: value")</FormLabel><Textarea rows={5} value={f.specs} onChange={set("specs")} /></FormControl>
            </SimpleGrid>
            <Checkbox isChecked={f.active} onChange={(e) => setF((x) => ({ ...x, active: e.target.checked }))}>Visible in store</Checkbox>
          </Stack>
        </ModalBody>
        <ModalFooter gap={2}><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="brand" onClick={submit} isDisabled={!valid} isLoading={busy}>Save</Button></ModalFooter>
      </ModalContent>
    </Modal>
  );
}

function Products() {
  const { data, loading, error, retry } = useAsync(listAllProducts, []);
  const [editing, setEditing] = useState(null);
  const [seeding, setSeeding] = useState(false);
  const [q, setQ] = useState("");
  const toast = useToast();
  const fail = useToastError();

  const seed = async () => {
    setSeeding(true);
    try { const n = await seedCatalog(); toast({ title: `Imported ${n} products`, status: "success" }); retry(); } catch (e) { fail(e); }
    setSeeding(false);
  };
  const remove = async (p) => {
    if (!window.confirm(`Delete "${shortName(p.name)}"? This can't be undone.`)) return;
    try { await deleteProduct(p.id); retry(); } catch (e) { fail(e); }
  };
  const quickStock = async (p, stock) => {
    try { await saveProduct({ ...p, stock }); retry(); } catch (e) { fail(e); }
  };
  const list = (data || []).filter((p) => `${p.name} ${p.brand}`.toLowerCase().includes(q.toLowerCase()));

  if (error) return <Alert status="error"><AlertIcon />{error.message}</Alert>;
  return (
    <Stack spacing={4}>
      <Flex gap={3} wrap="wrap">
        <Input maxW="300px" placeholder="Search products…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Box flex={1} />
        <Button variant="outline" onClick={seed} isLoading={seeding}>Import starter catalogue</Button>
        <Button variant="brand" onClick={() => setEditing(blank)}>+ Add product</Button>
      </Flex>
      {!loading && !data?.length && <Alert status="info"><AlertIcon />No products in Firestore yet. Click “Import starter catalogue” to copy the existing ones in. Until then, the store shows the fallback data.</Alert>}
      {loading ? <Skeleton h="200px" borderRadius="xl" /> : (
        <TableContainer bg="cardBg" borderWidth="1px" borderRadius="xl">
          <Table size="sm">
            <Thead><Tr><Th>Product</Th><Th>Category</Th><Th isNumeric>Price</Th><Th isNumeric>Stock</Th><Th>Status</Th><Th /></Tr></Thead>
            <Tbody>
              {list.map((p) => (
                <Tr key={p.id}>
                  <Td><HStack><Image src={p.img} alt="" boxSize="36px" objectFit="contain" bg="white" borderRadius="md" /><Text noOfLines={1} maxW="280px">{shortName(p.name)}</Text></HStack></Td>
                  <Td>{p.category}</Td>
                  <Td isNumeric>{formatINR(p.price)}</Td>
                  <Td isNumeric>
                    <NumberInput size="xs" w="72px" min={0} defaultValue={p.stock} onBlur={(e) => Number(e.target.value) !== p.stock && quickStock(p, Number(e.target.value))}><NumberInputField /></NumberInput>
                  </Td>
                  <Td><Badge colorScheme={p.active === false ? "gray" : "green"}>{p.active === false ? "Hidden" : "Live"}</Badge></Td>
                  <Td><HStack><Button size="xs" onClick={() => setEditing(p)}>Edit</Button><Button size="xs" colorScheme="red" variant="ghost" onClick={() => remove(p)}>Delete</Button></HStack></Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </TableContainer>
      )}
      {editing && <ProductForm product={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); retry(); }} />}
    </Stack>
  );
}

/* ---------------- Orders ---------------- */
function Orders() {
  const { data, loading, error, retry } = useAsync(listAllOrders, []);
  const fail = useToastError();
  const [filter, setFilter] = useState("");
  const change = async (id, status) => {
    try { await setOrderStatus(id, status); retry(); } catch (e) { fail(e); }
  };
  if (error) return <Alert status="error"><AlertIcon />{error.message}</Alert>;
  if (loading) return <Skeleton h="200px" borderRadius="xl" />;
  const list = data.filter((o) => !filter || o.status === filter);
  return (
    <Stack spacing={4}>
      <Select maxW="220px" placeholder="All statuses" value={filter} onChange={(e) => setFilter(e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</Select>
      {!list.length && <Text color="muted">No orders.</Text>}
      <TableContainer bg="cardBg" borderWidth="1px" borderRadius="xl">
        <Table size="sm">
          <Thead><Tr><Th>Order</Th><Th>Customer</Th><Th>Items</Th><Th isNumeric>Total</Th><Th>Status</Th></Tr></Thead>
          <Tbody>
            {list.map((o) => (
              <Tr key={o.id}>
                <Td><Text fontWeight={700}>{o.id}</Text><Text fontSize="xs" color="muted">{new Date(o.placedAt).toLocaleString("en-IN")}</Text></Td>
                <Td><Text>{o.address?.name}</Text><Text fontSize="xs" color="muted">{o.address?.city} - {o.address?.pincode}</Text></Td>
                <Td>{o.items.reduce((s, i) => s + i.qty, 0)}</Td>
                <Td isNumeric>{formatINR(o.totals?.total)}{o.coupon && <Text fontSize="xs" color="green.500">{o.coupon.code}</Text>}</Td>
                <Td><Select size="xs" w="130px" value={o.status || "confirmed"} onChange={(e) => change(o.id, e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</Select></Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </TableContainer>
    </Stack>
  );
}

/* ---------------- Coupons ---------------- */
function Coupons() {
  const { data, loading, error, retry } = useAsync(listCoupons, []);
  const [f, setF] = useState({ code: "", type: "percent", value: 10, minOrder: 0, maxDiscount: 0 });
  const fail = useToastError();
  const add = async () => {
    try { await saveCoupon(f); setF({ ...f, code: "" }); retry(); } catch (e) { fail(e); }
  };
  if (error) return <Alert status="error"><AlertIcon />{error.message}</Alert>;
  return (
    <Stack spacing={5}>
      <SimpleGrid columns={{ base: 2, md: 6 }} spacing={3} alignItems="end" bg="cardBg" borderWidth="1px" borderRadius="xl" p={4}>
        <FormControl><FormLabel fontSize="xs">Code</FormLabel><Input size="sm" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} placeholder="WELCOME10" /></FormControl>
        <FormControl><FormLabel fontSize="xs">Type</FormLabel><Select size="sm" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="percent">Percent</option><option value="flat">Flat ₹</option></Select></FormControl>
        <FormControl><FormLabel fontSize="xs">Value</FormLabel><Input size="sm" type="number" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} /></FormControl>
        <FormControl><FormLabel fontSize="xs">Min order ₹</FormLabel><Input size="sm" type="number" value={f.minOrder} onChange={(e) => setF({ ...f, minOrder: e.target.value })} /></FormControl>
        <FormControl><FormLabel fontSize="xs">Max discount ₹</FormLabel><Input size="sm" type="number" value={f.maxDiscount} onChange={(e) => setF({ ...f, maxDiscount: e.target.value })} /></FormControl>
        <Button size="sm" variant="brand" onClick={add} isDisabled={!f.code.trim() || !(Number(f.value) > 0)}>Save coupon</Button>
      </SimpleGrid>
      {loading ? <Skeleton h="100px" borderRadius="xl" /> : (
        <Stack>
          {!data.length && <Text color="muted">No coupons yet.</Text>}
          {data.map((c) => (
            <Flex key={c.code} bg="cardBg" borderWidth="1px" borderRadius="lg" p={3} align="center" gap={3} wrap="wrap">
              <Badge fontSize="sm" colorScheme="red">{c.code}</Badge>
              <Text fontSize="sm" flex={1}>{c.type === "flat" ? `₹${c.value} off` : `${c.value}% off`}{c.minOrder ? ` · min ₹${c.minOrder}` : ""}{c.maxDiscount ? ` · max ₹${c.maxDiscount}` : ""}</Text>
              <Button size="xs" colorScheme="red" variant="ghost" onClick={async () => { await deleteCoupon(c.code); retry(); }}>Delete</Button>
            </Flex>
          ))}
        </Stack>
      )}
    </Stack>
  );
}

export default function Admin() {
  return (
    <Box maxW="1200px" mx="auto" px={{ base: 3, md: 6 }} py={6}>
      <Heading size="lg" mb={1}>Admin dashboard</Heading>
      <Text color="muted" mb={5} fontSize="sm">Manage products, orders and coupons. All changes are enforced by Firestore security rules.</Text>
      <Tabs variant="soft-rounded" colorScheme="red" isLazy>
        <TabList overflowX="auto" pb={2}><Tab>Dashboard</Tab><Tab>Products</Tab><Tab>Orders</Tab><Tab>Coupons</Tab></TabList>
        <TabPanels>
          <TabPanel px={0}><Dashboard /></TabPanel>
          <TabPanel px={0}><Products /></TabPanel>
          <TabPanel px={0}><Orders /></TabPanel>
          <TabPanel px={0}><Coupons /></TabPanel>
        </TabPanels>
      </Tabs>
    </Box>
  );
}
