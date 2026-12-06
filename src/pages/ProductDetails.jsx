import { BRAND } from "../brand";
import React, { useEffect, useState } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import {
  Badge, Box, Breadcrumb, BreadcrumbItem, BreadcrumbLink, Button, Flex, Heading, HStack, IconButton, Image,
  List, ListIcon, ListItem, SimpleGrid, Skeleton, Stack, Tab, TabList, TabPanel, TabPanels, Tabs, Text, VStack,
} from "@chakra-ui/react";
import { CheckCircleIcon, StarIcon } from "@chakra-ui/icons";
import { FiHeart, FiTruck, FiRefreshCw, FiShield } from "react-icons/fi";
import { FaHeart } from "react-icons/fa";
import useAsync from "../hooks/useAsync";
import { fetchProduct } from "../api/products";
import { useShop } from "../context/ShopContext";
import { useAuth } from "../context/AuthContext";
import { deleteReview, getReviews, reviewsEnabled, saveReview, summarise } from "../services/reviews";
import { Textarea, useToast } from "@chakra-ui/react";
import Rating from "../components/Rating";
import ProductRail from "../components/ProductRail";
import { ErrorState } from "../components/ProductGrid";
import { formatINR, shortName } from "../utils/format";

const LABELS = { Laptop: ["Laptops", "/laptops"], Mobile: ["Mobiles", "/mobile"], TV: ["Televisions", "/televisions"], Audio: ["Audio", "/audio"], HomeAppliances: ["Home Appliances", "/homeappliances"] };

function Reviews({ productId, reviews, reload }) {
  const { user } = useAuth();
  const toast = useToast();
  const mine = reviews.find((r) => r.uid === user?.uid);
  const [rating, setRating] = useState(mine?.rating || 5);
  const [text, setText] = useState(mine?.text || "");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setRating(mine?.rating || 5); setText(mine?.text || ""); }, [mine?.rating, mine?.text]);

  const submit = async () => {
    setBusy(true);
    try { await saveReview(productId, user, { rating, text }); toast({ title: "Review saved", status: "success", duration: 2000 }); await reload(); }
    catch (e) { toast({ title: "Couldn't save review", description: e.message, status: "error" }); }
    setBusy(false);
  };
  const remove = async () => { try { await deleteReview(productId, user.uid); await reload(); } catch (e) { toast({ title: e.message, status: "error" }); } };

  if (!reviewsEnabled) return <Text color="muted">Reviews are available when the store is connected to Firebase.</Text>;
  return (
    <Stack spacing={5}>
      {user ? (
        <Box borderWidth="1px" borderRadius="lg" p={4}>
          <Text fontWeight={700} mb={2}>{mine ? "Your review" : "Write a review"}</Text>
          <HStack mb={2}>{[1, 2, 3, 4, 5].map((i) => (
            <IconButton key={i} size="sm" variant="ghost" aria-label={`${i} stars`} onClick={() => setRating(i)} icon={<StarIcon boxSize={5} color={i <= rating ? "orange.400" : "gray.300"} />} />
          ))}</HStack>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="What did you like or dislike?" rows={3} />
          <HStack mt={3}><Button variant="brand" size="sm" onClick={submit} isLoading={busy}>{mine ? "Update" : "Submit"}</Button>{mine && <Button size="sm" variant="ghost" onClick={remove}>Delete</Button>}</HStack>
        </Box>
      ) : <Text color="muted"><Button as={RouterLink} to="/login" variant="link" colorScheme="brand">Log in</Button> to write a review.</Text>}
      {!reviews.length && <Text color="muted">No reviews yet. Be the first!</Text>}
      {reviews.map((r) => (
        <Box key={r.uid} borderBottomWidth="1px" pb={3}>
          <HStack justify="space-between"><Text fontWeight={700}>{r.name}</Text><Text fontSize="xs" color="muted">{new Date(r.createdAt).toLocaleDateString("en-IN")}</Text></HStack>
          <Rating rating={r.rating} count={1} />
          {r.text && <Text mt={1} fontSize="sm" whiteSpace="pre-wrap">{r.text}</Text>}
        </Box>
      ))}
    </Stack>
  );
}

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, inWishlist, trackView } = useShop();
  const { data: p, loading, error, retry } = useAsync(() => fetchProduct(id), [id]);
  const [qty, setQty] = useState(1);
  const [imgIdx, setImgIdx] = useState(0);
  const { data: reviews, retry: reloadReviews } = useAsync(() => getReviews(id), [id]);
  const rs = summarise(reviews || []);

  useEffect(() => { setQty(1); setImgIdx(0); }, [id]);
  useEffect(() => { if (p) { trackView(p); document.title = `${shortName(p.name).slice(0, 60)} | ${BRAND.name}`; } }, [p, trackView]);

  if (error) return <ErrorState onRetry={retry} message={error.response?.status === 404 ? "We couldn't find that product." : undefined} />;
  if (loading || !p)
    return (
      <SimpleGrid maxW="1200px" mx="auto" p={6} columns={{ base: 1, md: 2 }} spacing={10}>
        <Skeleton h="400px" borderRadius="xl" /><Skeleton h="400px" borderRadius="xl" />
      </SimpleGrid>
    );

  const [catLabel, catTo] = LABELS[p.category] || ["Products", "/products"];
  const liked = inWishlist(p.id);
  const saved = p.mrp - p.price;
  const gallery = p.images?.length ? p.images : [p.img];
  const out = p.stock === 0;

  return (
    <Box maxW="1200px" mx="auto" px={{ base: 4, md: 6 }} py={6}>
      <Breadcrumb fontSize="sm" mb={5} color="muted">
        <BreadcrumbItem><BreadcrumbLink as={RouterLink} to="/">Home</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbItem><BreadcrumbLink as={RouterLink} to={catTo}>{catLabel}</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbItem isCurrentPage><BreadcrumbLink>{p.brand}</BreadcrumbLink></BreadcrumbItem>
      </Breadcrumb>

      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={{ base: 6, md: 12 }}>
        <Box>
          <Flex bg="white" borderRadius="xl" borderWidth="1px" p={6} align="center" justify="center" minH={{ base: "280px", md: "460px" }}>
            <Image src={gallery[imgIdx] || p.img} alt={shortName(p.name)} maxH={{ base: "260px", md: "420px" }} objectFit="contain" />
          </Flex>
          {gallery.length > 1 && (
            <HStack mt={3} spacing={2} overflowX="auto">
              {gallery.map((src, i) => (
                <Box key={src} as="button" onClick={() => setImgIdx(i)} bg="white" borderWidth="2px" borderRadius="md" p={1} borderColor={i === imgIdx ? "brand.500" : "transparent"} flexShrink={0} aria-label={`Image ${i + 1}`}>
                  <Image src={src} alt="" boxSize="56px" objectFit="contain" />
                </Box>
              ))}
            </HStack>
          )}
        </Box>

        <Stack spacing={5}>
          <Box>
            <Text color="brand.500" fontWeight={700} fontSize="sm" textTransform="uppercase">{p.brand}</Text>
            <Heading size={{ base: "md", md: "lg" }} lineHeight="short" mt={1}>{shortName(p.name)}</Heading>
            <Box mt={2}><Rating rating={rs.avg} count={rs.count} size={4} /></Box>
          </Box>

          <Box>
            <HStack align="baseline" spacing={3} wrap="wrap">
              <Text fontSize="3xl" fontWeight={800} color="navy.500" _dark={{ color: "blue.200" }}>{formatINR(p.price)}</Text>
              {p.mrp > p.price && <Text color="muted" textDecoration="line-through">{formatINR(p.mrp)}</Text>}
              {p.save > 0 && <Badge colorScheme="green" fontSize="sm">{p.save}% off</Badge>}
            </HStack>
            {saved > 0 && <Text color="green.500" fontSize="sm" fontWeight={600}>You save {formatINR(saved)}</Text>}
            {p.emi > 0 && <Text fontSize="sm" color="muted" mt={1}>No-cost EMI from {formatINR(p.emi)}/month</Text>}
          </Box>

          {out ? <Badge colorScheme="red" w="fit-content" fontSize="sm">Out of stock</Badge>
            : p.stock <= 5 && <Badge colorScheme="orange" w="fit-content" fontSize="sm">Only {p.stock} left</Badge>}
          <HStack>
            <HStack borderWidth="1px" borderRadius="lg">
              <Button size="sm" variant="ghost" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</Button>
              <Text w="24px" textAlign="center" fontWeight={700}>{qty}</Text>
              <Button size="sm" variant="ghost" onClick={() => setQty((q) => Math.min(5, q + 1))} aria-label="Increase quantity">+</Button>
            </HStack>
            <IconButton aria-label="Toggle wishlist" icon={liked ? <FaHeart /> : <FiHeart />} variant="outline" color={liked ? "brand.500" : undefined} onClick={() => toggleWishlist(p)} />
          </HStack>

          <Stack direction={{ base: "column", sm: "row" }}>
            <Button flex={1} size="lg" variant="outline" borderColor="brand.500" color="brand.500" onClick={() => addToCart(p, qty)} isDisabled={out}>Add to cart</Button>
            <Button flex={1} size="lg" variant="brand" isDisabled={out} onClick={() => { addToCart(p, qty, { silent: true }); navigate("/cart"); }}>Buy now</Button>
          </Stack>

          <SimpleGrid columns={3} spacing={2} fontSize="xs" textAlign="center" color="muted">
            <VStack><FiTruck size={20} /><Text>Free delivery over ₹5,000</Text></VStack>
            <VStack><FiRefreshCw size={20} /><Text>7-day returns</Text></VStack>
            <VStack><FiShield size={20} /><Text>{p.warranty}-year warranty</Text></VStack>
          </SimpleGrid>
        </Stack>
      </SimpleGrid>

      <Tabs mt={10} variant="enclosed" colorScheme="red" bg="cardBg" borderRadius="xl" borderWidth="1px">
        <TabList><Tab>Overview</Tab><Tab>Specifications</Tab><Tab>Reviews{rs.count ? ` (${rs.count})` : ""}</Tab></TabList>
        <TabPanels>
          <TabPanel>
            {p.description && <Text mb={4}>{p.description}</Text>}
            <List spacing={2}>
              {p.keyfeatures?.map((f) => (<ListItem key={f}><ListIcon as={CheckCircleIcon} color="green.500" />{f}</ListItem>))}
            </List>
          </TabPanel>
          <TabPanel>
            <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3} fontSize="sm">
              {[...Object.entries(p.specs || {}), ["Brand", p.brand], ["Category", p.category], ["Warranty", `${p.warranty} year(s)`], ...(p.emi ? [["EMI", `${formatINR(p.emi)}/month`]] : [])].map(([k, v]) => (
                <Flex key={k} justify="space-between" borderBottomWidth="1px" pb={2}><Text color="muted">{k}</Text><Text fontWeight={600}>{v}</Text></Flex>
              ))}
            </SimpleGrid>
          </TabPanel>
          <TabPanel><Reviews productId={p.id} reviews={reviews || []} reload={reloadReviews} /></TabPanel>
        </TabPanels>
      </Tabs>

      <Box mt={10}>
        <ProductRail title="You might also like" query={{ category: p.category }} limit={9} excludeId={p.id} />
      </Box>
    </Box>
  );
}
