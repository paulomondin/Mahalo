import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Mail, ArrowLeft } from "lucide-react";

export function ForgotPassword() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const forgotPasswordMutation = trpc.auth.forgotPassword.useMutation({
    onSuccess: (data) => {
      setSubmitted(true);
      toast({
        title: "Email enviado!",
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
    forgotPasswordMutation.mutate({ email });
  };

  if (submitted) {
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
            <h1 className="text-3xl font-serif text-[#8B7355] mb-2">Email Enviado!</h1>
          </div>

          {/* Card de Sucesso */}
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Mail className="w-8 h-8 text-green-600" />
            </div>
            
            <p className="text-gray-600 mb-6">
              Se o email <strong>{email}</strong> estiver cadastrado, você receberá instruções para redefinir sua senha.
            </p>

            <p className="text-sm text-gray-500 mb-6">
              Verifique sua caixa de entrada e também a pasta de spam.
            </p>

            <Link href="/login">
              <Button className="w-full h-12 bg-[#8B7355] hover:bg-[#6F5B45] text-white font-medium">
                Voltar para o login
              </Button>
            </Link>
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
          <h1 className="text-3xl font-serif text-[#8B7355] mb-2">Esqueci Minha Senha</h1>
          <p className="text-gray-600">Digite seu email para recuperar o acesso</p>
        </div>

        {/* Card de Recuperação */}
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

            {/* Botão Enviar */}
            <Button
              type="submit"
              disabled={forgotPasswordMutation.isPending}
              className="w-full h-12 bg-[#8B7355] hover:bg-[#6F5B45] text-white font-medium text-base"
            >
              {forgotPasswordMutation.isPending ? (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Enviando...
                </div>
              ) : (
                "Enviar instruções"
              )}
            </Button>
          </form>

          {/* Link Voltar */}
          <div className="mt-6 text-center">
            <Link href="/login" className="inline-flex items-center gap-2 text-sm text-[#8B7355] hover:text-[#6F5B45] transition-colors">
              <ArrowLeft className="w-4 h-4" />
              Voltar para o login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
