import { Switch, Route } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { ScrollToTop } from "@/components/motion/ScrollToTop";
import { FlyToCart } from "@/components/motion/FlyToCart";

// Pages
import HomePage from "@/pages/home";
import ProductsPage from "@/pages/products";
import ProductDetailPage from "@/pages/product-detail";
import CategoryPage from "@/pages/category";
import AuthPage from "@/pages/auth";
import CartPage from "@/pages/cart";
import CheckoutPage from "@/pages/checkout";
import AccountPage from "@/pages/account";
import OrdersPage from "@/pages/orders";
import SearchPage from "@/pages/search";
import AboutPage from "@/pages/about";
import ContactPage from "@/pages/contact";
import { ShippingPolicyPage, ReturnPolicyPage, PrivacyPage, TermsPage } from "@/pages/legal";
import AdminPage from "@/pages/admin";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SmoothScroll />
      <ScrollToTop />
      <FlyToCart />
      <Toaster position="top-right" richColors closeButton />
      <Switch>
        <Route path="/" component={HomePage} />
        <Route path="/products" component={ProductsPage} />
        <Route path="/products/:slug">{(params) => <ProductDetailPage slug={params.slug} />}</Route>
        <Route path="/category/:slug">{(params) => <CategoryPage slug={params.slug} />}</Route>
        <Route path="/auth" component={AuthPage} />
        <Route path="/login" component={AuthPage} />
        <Route path="/register" component={AuthPage} />
        <Route path="/cart" component={CartPage} />
        <Route path="/checkout" component={CheckoutPage} />
        <Route path="/account" component={AccountPage} />
        <Route path="/account/orders" component={OrdersPage} />
        <Route path="/account/reviews" component={AccountPage} />
        <Route path="/search" component={SearchPage} />
        <Route path="/about" component={AboutPage} />
        <Route path="/contact" component={ContactPage} />
        <Route path="/shipping-policy" component={ShippingPolicyPage} />
        <Route path="/return-policy" component={ReturnPolicyPage} />
        <Route path="/privacy" component={PrivacyPage} />
        <Route path="/terms" component={TermsPage} />
        <Route path="/admin" component={AdminPage} />
        <Route component={NotFound} />
      </Switch>
    </QueryClientProvider>
  );
}
