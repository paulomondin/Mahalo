import { useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
  const [, setLocation] = useLocation();
  const { data: user, isLoading } = trpc.auth.me.useQuery();

  useEffect(() => {
    if (!isLoading) {
      // Se não está logado, redirecionar para login
      if (!user) {
        setLocation("/login");
        return;
      }

      // Se requer admin mas usuário não é admin, redirecionar para home
      if (requireAdmin && user.role !== "admin") {
        setLocation("/");
      }
    }
  }, [user, isLoading, requireAdmin, setLocation]);

  // Mostrar loading enquanto verifica autenticação
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#F5F1ED] to-[#E8DED6]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#8B7355] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Verificando autenticação...</p>
        </div>
      </div>
    );
  }

  // Se não está logado ou não tem permissão, não renderizar (redirecionamento já foi feito)
  if (!user || (requireAdmin && user.role !== "admin")) {
    return null;
  }

  // Usuário autenticado e com permissão
  return <>{children}</>;
}
