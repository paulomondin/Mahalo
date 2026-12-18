import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ShoppingCart, User, Search, Menu, X, ChevronDown, Settings, Package, Heart } from "lucide-react";
import { useState, useRef, useCallback } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { trpc } from "@/lib/trpc";
import { useCart } from "@/contexts/CartContext";

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredCategory, setHoveredCategory] = useState<number | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleCategoryEnter = useCallback((id: number) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setHoveredCategory(id);
  }, []);

  const handleCategoryLeave = useCallback(() => {
    closeTimerRef.current = setTimeout(() => {
      setHoveredCategory(null);
    }, 150);
  }, []);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { data: searchResults = [] } = trpc.products.search.useQuery(
    { query: searchQuery },
    { enabled: searchQuery.length > 0 }
  );
  const { data: allCategories = [] } = trpc.categories.list.useQuery();
  
  // Separar categorias principais e subcategorias
  const mainCategories = allCategories.filter(cat => !cat.parentId);
  const getSubcategories = (parentId: number) => 
    allCategories.filter(cat => cat.parentId === parentId);
  const { data: user } = trpc.auth.me.useQuery();
  const { totalItems } = useCart();
  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: () => {
      window.location.href = "/";
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <header className="sticky top-0 z-50 bg-background border-b border-border shadow-sm">
      <div className="container mx-auto px-4">
        {/* Header Principal */}
        <div className="flex items-center justify-between h-20">
          {/* Menu Hamburguer - Mobile */}
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden text-foreground"
              >
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[280px] bg-background flex flex-col h-full">
              <SheetHeader>
                <SheetTitle className="text-left font-semibold text-foreground flex items-center justify-between">
                  Menu
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setMenuOpen(false)}
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </SheetTitle>
              </SheetHeader>
              <nav className="mt-8 space-y-1 overflow-y-auto flex-1 pb-8 pr-1">
                <Link href="/">
                  <Button
                    variant="ghost"
                    className="w-full justify-start text-foreground hover:bg-accent"
                    onClick={() => setMenuOpen(false)}
                  >
                    Início
                  </Button>
                </Link>
                {mainCategories.map((category) => (
                  <div key={category.id}>
                    <Link href={`/categoria/${category.slug}`}>
                      <Button
                        variant="ghost"
                        className="w-full justify-start text-foreground hover:bg-accent uppercase"
                        onClick={() => setMenuOpen(false)}
                      >
                        {category.name}
                      </Button>
                    </Link>
                    {/* Subcategorias no mobile */}
                    {getSubcategories(category.id).length > 0 && (
                      <div className="ml-4 mt-1 space-y-1">
                        {getSubcategories(category.id).map((sub) => (
                          <Link key={sub.id} href={`/categoria/${sub.slug}`}>
                            <Button
                              variant="ghost"
                              className="w-full justify-start text-sm text-muted-foreground hover:bg-accent"
                              onClick={() => setMenuOpen(false)}
                            >
                              {sub.name}
                            </Button>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                
                {/* Link para admin no mobile */}
                {user?.role === "admin" && (
                  <>
                    <div className="my-4 border-t border-border" />
                    <Link href="/admin">
                      <Button
                        variant="ghost"
                        className="w-full justify-start text-foreground hover:bg-accent"
                        onClick={() => setMenuOpen(false)}
                      >
                        <Settings className="w-4 h-4 mr-2" />
                        Painel Admin
                      </Button>
                    </Link>
                  </>
                )}
              </nav>
            </SheetContent>
          </Sheet>

          {/* Logo - Centralizado e maior */}
          <Link href="/">
            <div className="flex items-center justify-center cursor-pointer">
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden border-2 border-primary/20 shadow-sm hover:shadow-md transition-shadow">
                <img
                  src="/mahalo-logo.png"
                  alt="Mahalo Personalizado"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </Link>

          {/* Ações - Desktop */}
          <div className="flex items-center gap-2 md:gap-4">
            <Sheet open={searchOpen} onOpenChange={setSearchOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-foreground hover:bg-accent"
                >
                  <Search className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="top" className="h-[80vh] overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>Buscar Produtos</SheetTitle>
                </SheetHeader>
                <div className="mt-6">
                  <input
                    type="text"
                    placeholder="Digite o nome do produto..."
                    className="w-full px-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoFocus
                  />
                  
                  {searchQuery.length > 0 && (
                    <div className="mt-6">
                      {searchResults.length === 0 ? (
                        <p className="text-center text-muted-foreground py-8">
                          Nenhum produto encontrado.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {searchResults.map((product) => (
                            <Link
                              key={product.id}
                              href={`/produto/${product.id}`}
                              onClick={() => {
                                setSearchOpen(false);
                                setSearchQuery("");
                              }}
                            >
                              <div className="flex gap-4 p-4 border border-border rounded-lg hover:bg-accent transition-colors cursor-pointer">
                                <img
                                  src={product.imageUrl}
                                  alt={product.name}
                                  className="w-20 h-20 object-cover rounded"
                                />
                                <div className="flex-1">
                                  <h3 className="font-medium text-sm mb-1">
                                    {product.name}
                                  </h3>
                                  <p className="text-lg font-bold text-primary">
                                    R$ {(product.price / 100).toFixed(2)}
                                  </p>
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
            
            {/* Menu de Usuário */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-foreground hover:bg-accent"
                  >
                    <User className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-1.5 text-sm font-medium">
                    {user.name || user.email}
                  </div>
                  <DropdownMenuSeparator />
                  
                  <Link href="/meus-pedidos">
                    <DropdownMenuItem className="cursor-pointer">
                      <Package className="w-4 h-4 mr-2" />
                      Meus Pedidos
                    </DropdownMenuItem>
                  </Link>
                  
                  <Link href="/lista-desejos">
                    <DropdownMenuItem className="cursor-pointer">
                      <Heart className="w-4 h-4 mr-2" />
                      Lista de Desejos
                    </DropdownMenuItem>
                  </Link>
                  
                  {user.role === "admin" && (
                    <>
                      <DropdownMenuSeparator />
                      <Link href="/admin">
                        <DropdownMenuItem className="cursor-pointer">
                          <Settings className="w-4 h-4 mr-2" />
                          Painel Admin
                        </DropdownMenuItem>
                      </Link>
                    </>
                  )}
                  
                  <DropdownMenuSeparator />
                  
                  <DropdownMenuItem 
                    className="cursor-pointer text-red-600"
                    onClick={handleLogout}
                    disabled={logoutMutation.isPending}
                  >
                    {logoutMutation.isPending ? "Saindo..." : "Sair"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link href="/login">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-foreground hover:bg-accent"
                >
                  <User className="h-5 w-5" />
                </Button>
              </Link>
            )}
            
            <Link href="/carrinho">
              <Button
                variant="ghost"
                size="icon"
                className="relative text-foreground hover:bg-accent"
              >
                <ShoppingCart className="h-5 w-5" />
                {totalItems > 0 && (
                  <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
                    {totalItems}
                  </span>
                )}
              </Button>
            </Link>
          </div>
        </div>

        {/* Menu de Categorias - Desktop (Linha separada) com Dropdown */}
        <nav className="hidden lg:flex items-center justify-center gap-8 py-3 border-t border-border/50">
          <Link href="/" className="text-sm font-medium text-foreground hover:text-primary transition-colors">
            Início
          </Link>
          {mainCategories.slice(0, 5).map((category) => (
            <div
              key={category.id}
              className="relative group"
              onMouseEnter={() => handleCategoryEnter(category.id)}
              onMouseLeave={handleCategoryLeave}
            >
              <Link href={`/categoria/${category.slug}`} className="text-sm font-medium text-foreground hover:text-primary transition-colors flex items-center gap-1">
                {category.name}
                {getSubcategories(category.id).length > 0 && (
                  <ChevronDown className="w-3 h-3" />
                )}
              </Link>

              {/* Dropdown de Subcategorias */}
              {getSubcategories(category.id).length > 0 && hoveredCategory === category.id && (
                <div
                  className="absolute top-full left-0 mt-2 bg-background border border-border rounded-lg shadow-lg py-2 min-w-[220px] animate-in fade-in slide-in-from-top-2 duration-200"
                  onMouseEnter={() => handleCategoryEnter(category.id)}
                  onMouseLeave={handleCategoryLeave}
                >
                  {getSubcategories(category.id).map((subcategory) => (
                    <Link
                      key={subcategory.id}
                      href={`/categoria/${subcategory.slug}`}
                      className="block px-4 py-2 text-sm text-foreground hover:bg-accent hover:text-primary transition-colors"
                    >
                      {subcategory.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          <Link href="/produtos" className="text-sm font-medium text-foreground hover:text-primary transition-colors">
            Todos os Produtos
          </Link>
        </nav>
      </div>
    </header>
  );
}
