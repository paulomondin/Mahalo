import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { LogIn, Mail, Lock, Eye, EyeOff } from "lucide-react";

export function Login() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: async (data) => {
      toast({
        title: "Login realizado!",
        description: `Bem-vindo, ${data.user.name}!`,
      });

      // Usar hard redirect (window.location.href) para garantir que o estado
      // de autenticação seja recarregado completamente com o cookie já setado.
      // Isso evita race condition onde o ProtectedRoute ainda vê cache vazio.
      if (data.user.role === "admin") {
        window.location.href = "/admin";
      } else {
        window.location.href = "/";
      }
    },
    onError: (error) => {
      toast({
        title: "Erro no login",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate({ email, password });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F5F1ED] to-[#E8DED6] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo e Header */}
        <div className="text-center mb-8">
          <Link href="/">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-full shadow-lg mb-4 cursor-pointer hover:shadow-xl transition-shadow">
              <span className="text-3xl font-serif text-[#8B7355]">M</span>
            </div>
          </Link>
          <h1 className="text-3xl font-serif text-[#8B7355] mb-2">Mahalo Personalizado</h1>
          <p className="text-gray-600">Entre na sua conta</p>
        </div>

        {/* Card de Login */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-700">
                Email
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="pl-10 h-12 border-gray-300 focus:border-[#8B7355] focus:ring-[#8B7355]"
                />
              </div>
            </div>

            {/* Senha */}
            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-700">
                Senha
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pl-10 pr-10 h-12 border-gray-300 focus:border-[#8B7355] focus:ring-[#8B7355]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Link Esqueci Senha */}
            <div className="text-right">
              <Link href="/forgot-password" className="text-sm text-[#8B7355] hover:text-[#6F5B45] transition-colors">
                Esqueci minha senha
              </Link>
            </div>

            {/* Botão Entrar */}
            <Button
              type="submit"
              disabled={loginMutation.isPending}
              className="w-full h-12 bg-[#8B7355] hover:bg-[#6F5B45] text-white font-medium text-base"
            >
              {loginMutation.isPending ? (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Entrando...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <LogIn className="w-5 h-5" />
                  Entrar
                </div>
              )}
            </Button>
          </form>

          {/* Divisor */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white text-gray-500">Não tem uma conta?</span>
            </div>
          </div>

          {/* Link Cadastro */}
          <Link href="/signup">
            <Button
              type="button"
              variant="outline"
              className="w-full h-12 border-2 border-[#8B7355] text-[#8B7355] hover:bg-[#8B7355] hover:text-white font-medium text-base"
            >
              Criar conta
            </Button>
          </Link>
        </div>

        {/* Footer */}
        <div className="text-center mt-6 text-sm text-gray-600">
          <Link href="/" className="hover:text-[#8B7355] transition-colors">
            ← Voltar para a loja
          </Link>
        </div>
      </div>
    </div>
  );
}
