import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Lock, CheckCircle } from "lucide-react";

export function ResetPassword() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Extrair token da URL
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get("token");
    if (tokenParam) {
      setToken(tokenParam);
    }
  }, []);

  const resetPasswordMutation = trpc.auth.resetPassword.useMutation({
    onSuccess: (data) => {
      setSuccess(true);
      toast({
        title: "Senha redefinida!",
        description: data.message,
      });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    resetPasswordMutation.mutate({ token, password, confirmPassword });
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F5F1ED] to-[#E8DED6] flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
            <p className="text-gray-600 mb-6">
              Link inválido ou expirado.
            </p>
            <Link href="/forgot-password">
              <Button className="w-full h-12 bg-[#8B7355] hover:bg-[#6F5B45] text-white font-medium">
                Solicitar novo link
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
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
            <h1 className="text-3xl font-serif text-[#8B7355] mb-2">Senha Redefinida!</h1>
          </div>

          {/* Card de Sucesso */}
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            
            <p className="text-gray-600 mb-6">
              Sua senha foi redefinida com sucesso! Agora você pode fazer login com sua nova senha.
            </p>

            <Button 
              onClick={() => setLocation("/login")}
              className="w-full h-12 bg-[#8B7355] hover:bg-[#6F5B45] text-white font-medium"
            >
              Fazer login
            </Button>
          </div>
        </div>
      </div>
    );
  }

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
          <h1 className="text-3xl font-serif text-[#8B7355] mb-2">Redefinir Senha</h1>
          <p className="text-gray-600">Digite sua nova senha</p>
        </div>

        {/* Card de Redefinição */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Nova Senha */}
            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-700">
                Nova senha
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  id="password"
                  type="password"
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="pl-10 h-12 border-gray-300 focus:border-[#8B7355] focus:ring-[#8B7355]"
                />
              </div>
            </div>

            {/* Confirmar Nova Senha */}
            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-gray-700">
                Confirmar nova senha
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Digite a senha novamente"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  className="pl-10 h-12 border-gray-300 focus:border-[#8B7355] focus:ring-[#8B7355]"
                />
              </div>
            </div>

            {/* Botão Redefinir */}
            <Button
              type="submit"
              disabled={resetPasswordMutation.isPending}
              className="w-full h-12 bg-[#8B7355] hover:bg-[#6F5B45] text-white font-medium text-base"
            >
              {resetPasswordMutation.isPending ? (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Redefinindo...
                </div>
              ) : (
                "Redefinir senha"
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
