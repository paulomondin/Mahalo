import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import Category from "./pages/Category";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import PaymentTest from "./pages/PaymentTest";
import About from "./pages/About";
import MyOrders from "./pages/MyOrders";
import Wishlist from "./pages/Wishlist";
import { PoliticaTroca } from "./pages/PoliticaTroca";
import { PoliticaPrivacidade } from "./pages/PoliticaPrivacidade";
import { TermosUso } from "./pages/TermosUso";
import { PrazoProducao } from "./pages/PrazoProducao";
import PedidoSucesso from "./pages/PedidoSucesso";
import { AdminDashboard } from "./pages/admin/Dashboard";
import AdminCategories from "./pages/admin/Categories";
import { AdminProducts } from "./pages/admin/Products";
import { AdminOrders } from "./pages/admin/Orders";
import { AdminCustomers } from "./pages/admin/Customers";
import { AdminCoupons } from "./pages/admin/Coupons";
import { AdminImportExport } from "./pages/admin/ImportExport";
import AdminBanners from "./pages/admin/Banners";
import { AdminPdv } from "./pages/admin/Pdv";
import { AdminStockMovements } from "./pages/admin/StockMovements";
import { Login } from "./pages/Login";
import { Signup } from "./pages/Signup";
import { ForgotPassword } from "./pages/ForgotPassword";
import { ResetPassword } from "./pages/ResetPassword";
import { ProtectedRoute } from "./components/ProtectedRoute";

function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/login"} component={Login} />
      <Route path={"/signup"} component={Signup} />
      <Route path={"/forgot-password"} component={ForgotPassword} />
      <Route path={"/reset-password"} component={ResetPassword} />
      <Route path={"/produtos"} component={Products} />
      <Route path={"/produto/:id"} component={ProductDetail} />
      <Route path={"/categoria/:slug"} component={Category} />
      <Route path={"/carrinho"} component={Cart} />
      <Route path={"/checkout"} component={Checkout} />
      <Route path={"/pagamento-teste"} component={PaymentTest} />
      <Route path={"/pedido-sucesso"} component={PedidoSucesso} />
      <Route path={"/quem-somos"} component={About} />
      <Route path={"/meus-pedidos"}>
        <ProtectedRoute>
          <MyOrders />
        </ProtectedRoute>
      </Route>
      <Route path={"/lista-desejos"} component={Wishlist} />
      <Route path={"/politica-troca"} component={PoliticaTroca} />
      <Route path={"/politica-privacidade"} component={PoliticaPrivacidade} />
      <Route path={"/termos-uso"} component={TermosUso} />
      <Route path={"/prazo-producao"} component={PrazoProducao} />
      <Route path={"/admin"}>
        <ProtectedRoute requireAdmin>
          <AdminDashboard />
        </ProtectedRoute>
      </Route>
      <Route path={"/admin/categories"}>
        <ProtectedRoute requireAdmin>
          <AdminCategories />
        </ProtectedRoute>
      </Route>
      <Route path={"/admin/products"}>
        <ProtectedRoute requireAdmin>
          <AdminProducts />
        </ProtectedRoute>
      </Route>
      <Route path={"/admin/orders"}>
        <ProtectedRoute requireAdmin>
          <AdminOrders />
        </ProtectedRoute>
      </Route>
      <Route path={"/admin/customers"}>
        <ProtectedRoute requireAdmin>
          <AdminCustomers />
        </ProtectedRoute>
      </Route>
      <Route path={"/admin/coupons"}>
        <ProtectedRoute requireAdmin>
          <AdminCoupons />
        </ProtectedRoute>
      </Route>
      <Route path={"/admin/import-export"}>
        <ProtectedRoute requireAdmin>
          <AdminImportExport />
        </ProtectedRoute>
      </Route>
      <Route path={"/admin/banners"}>
        <ProtectedRoute requireAdmin>
          <AdminBanners />
        </ProtectedRoute>
      </Route>
      <Route path={"/admin/pdv"}>
        <ProtectedRoute requireAdmin>
          <AdminPdv />
        </ProtectedRoute>
      </Route>
      <Route path={"/admin/stock-movements"}>
        <ProtectedRoute requireAdmin>
          <AdminStockMovements />
        </ProtectedRoute>
      </Route>
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
