import { useEffect, useState, useRef } from "react";
import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import {
  CheckCircle,
  Package,
  Copy,
  QrCode,
  CreditCard,
  Clock,
  Loader2,
  PartyPopper,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useToast } from "@/hooks/use-toast";

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; icon: React.ReactNode; description: string }> = {
  pending: {
    label: "Aguardando Pagamento",
    color: "text-yellow-700",
    bg: "bg-yellow-50",
    border: "border-yellow-200",
    icon: <Clock className="w-5 h-5 text-yellow-600 animate-pulse" />,
    description: "Seu pedido foi criado. Realize o pagamento para confirmar.",
  },
  processing: {
    label: "Pagamento em Análise",
    color: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    icon: <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />,
    description: "Seu pagamento está sendo analisado. Em breve será confirmado.",
  },
  paid: {
    label: "Pagamento Confirmado!",
    color: "text-green-700",
    bg: "bg-green-50",
    border: "border-green-200",
    icon: <PartyPopper className="w-5 h-5 text-green-600" />,
    description: "Pagamento recebido com sucesso! Seu pedido entrou em produção.",
  },
  shipped: {
    label: "Pedido Enviado",
    color: "text-purple-700",
    bg: "bg-purple-50",
    border: "border-purple-200",
    icon: <Package className="w-5 h-5 text-purple-600" />,
    description: "Seu pedido foi enviado e está a caminho!",
  },
  cancelled: {
    label: "Pedido Cancelado",
    color: "text-red-700",
    bg: "bg-red-50",
    border: "border-red-200",
    icon: <Clock className="w-5 h-5 text-red-600" />,
    description: "Este pedido foi cancelado.",
  },
};

export default function PedidoSucesso() {
  const [, setLocation] = useLocation();
  const [orderNumber, setOrderNumber] = useState("");
  const [orderId, setOrderId] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [currentStatus, setCurrentStatus] = useState<string>("pending");
  const [justPaid, setJustPaid] = useState(false);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { toast } = useToast();
  const utils = trpc.useUtils();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const number = params.get("number");
    const id = params.get("id");
    const method = params.get("method");
    if (number) setOrderNumber(number);
    if (id) setOrderId(Number(id));
    if (method) setPaymentMethod(method);
  }, []);

  // Buscar detalhes do pedido
  const { data: order, refetch } = trpc.orders.getById.useQuery(
    { id: orderId! },
    { enabled: !!orderId }
  );

  // Atualizar status local quando os dados chegam
  useEffect(() => {
    if (order) {
      const newStatus = (order as any).status ?? "pending";
      if (newStatus !== currentStatus) {
        if (newStatus === "paid" && currentStatus === "pending") {
          setJustPaid(true);
          toast({
            title: "✅ Pagamento Confirmado!",
            description: "Seu pedido entrou em produção. Obrigado!",
          });
        }
        setCurrentStatus(newStatus);
      }
    }
  }, [order]);

  // Polling a cada 5 segundos enquanto o pedido estiver pendente
  useEffect(() => {
    if (!orderId) return;

    const shouldPoll = currentStatus === "pending" || currentStatus === "processing";
    if (!shouldPoll) {
      if (pollingRef.current) clearInterval(pollingRef.current);
      return;
    }

    pollingRef.current = setInterval(() => {
      refetch();
    }, 5000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [orderId, currentStatus, refetch]);

  const pixText = (order as any)?.pagbankPixCode ?? null;
  const pixQrUrl = (order as any)?.pagbankPixQrUrl ?? null;

  const isPix = paymentMethod === "PIX";
  const isCard = paymentMethod === "CREDIT_CARD";

  const statusInfo = STATUS_CONFIG[currentStatus] ?? STATUS_CONFIG.pending;

  const copyPix = () => {
    if (pixText) {
      navigator.clipboard.writeText(pixText);
      toast({ title: "Código PIX copiado!", description: "Cole no seu app de pagamento." });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F5]">
      <Header />

      <main className="flex-1 flex items-center justify-center py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto bg-white rounded-2xl p-8 md:p-12 shadow-lg text-center space-y-6">

            {/* Ícone principal */}
            <div className="flex justify-center">
              {justPaid ? (
                <PartyPopper className="w-24 h-24 text-green-500" />
              ) : (
                <CheckCircle className="w-24 h-24 text-[#A67C52]" />
              )}
            </div>

            <h1 className="text-3xl md:text-4xl font-semibold text-[#A67C52]">
              {justPaid ? "Pagamento Confirmado!" : "Pedido Realizado!"}
            </h1>

            {/* Número do pedido */}
            {orderNumber && (
              <div className="bg-[#FAF7F5] rounded-xl p-4">
                <p className="text-[#8B7355] text-sm mb-1">Número do Pedido</p>
                <p className="text-xl font-semibold text-[#A67C52]">{orderNumber}</p>
              </div>
            )}

            {/* Status em tempo real */}
            <div className={`${statusInfo.bg} ${statusInfo.border} border rounded-xl p-4 flex items-center gap-3`}>
              {statusInfo.icon}
              <div className="text-left">
                <p className={`font-semibold text-sm ${statusInfo.color}`}>{statusInfo.label}</p>
                <p className={`text-xs ${statusInfo.color} opacity-80`}>{statusInfo.description}</p>
              </div>
              {(currentStatus === "pending" || currentStatus === "processing") && (
                <div className="ml-auto flex items-center gap-1 text-xs text-gray-400">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>atualizando...</span>
                </div>
              )}
            </div>

            {/* Seção PIX */}
            {isPix && currentStatus !== "paid" && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-center gap-2 text-green-700">
                  <QrCode className="w-6 h-6" />
                  <h2 className="text-lg font-semibold">Pague com PIX</h2>
                </div>

                {pixQrUrl ? (
                  <>
                    <p className="text-green-700 text-sm">
                      Escaneie o QR Code abaixo ou copie o código PIX para pagar:
                    </p>
                    <div className="flex justify-center">
                      <img
                        src={pixQrUrl}
                        alt="QR Code PIX"
                        className="w-48 h-48 border-4 border-white rounded-xl shadow"
                      />
                    </div>
                    {pixText && (
                      <div className="space-y-2">
                        <p className="text-xs text-green-600 font-medium">Código PIX Copia e Cola:</p>
                        <div className="bg-white border border-green-200 rounded-lg p-3 text-xs text-gray-600 break-all font-mono max-h-20 overflow-y-auto">
                          {pixText}
                        </div>
                        <Button
                          onClick={copyPix}
                          className="w-full bg-green-600 hover:bg-green-700 text-white rounded-full"
                        >
                          <Copy className="w-4 h-4 mr-2" />
                          Copiar Código PIX
                        </Button>
                      </div>
                    )}
                    <p className="text-xs text-green-600">
                      ⏰ O código expira em 24 horas. Após o pagamento, o status acima será atualizado automaticamente.
                    </p>
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="flex justify-center">
                      <div className="w-48 h-48 bg-green-100 rounded-xl flex items-center justify-center animate-pulse">
                        <QrCode className="w-16 h-16 text-green-400" />
                      </div>
                    </div>
                    <p className="text-xs text-green-600">
                      Acesse "Meus Pedidos" para ver o QR Code assim que estiver disponível.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Confirmação de pagamento PIX */}
            {isPix && currentStatus === "paid" && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center space-y-2">
                <PartyPopper className="w-10 h-10 text-green-500 mx-auto" />
                <p className="text-green-700 font-semibold">PIX recebido com sucesso!</p>
                <p className="text-green-600 text-sm">Seu pedido já entrou em produção. Obrigado pela compra! 💝</p>
              </div>
            )}

            {/* Seção Cartão */}
            {isCard && (
              <div className={`${statusInfo.bg} ${statusInfo.border} border rounded-xl p-6`}>
                <div className="flex items-center justify-center gap-2 mb-3">
                  <CreditCard className={`w-6 h-6 ${statusInfo.color}`} />
                  <h2 className={`text-lg font-semibold ${statusInfo.color}`}>Pagamento com Cartão</h2>
                </div>
                <p className={`text-sm ${statusInfo.color}`}>
                  {currentStatus === "paid"
                    ? "Pagamento aprovado! Seu pedido já entrou em produção. 🎉"
                    : "Seu pagamento está sendo processado. O status será atualizado automaticamente."}
                </p>
              </div>
            )}

            {/* Próximos Passos */}
            <div className="space-y-3 text-left bg-[#FAF7F5] rounded-xl p-6">
              <h2 className="text-base font-semibold text-[#A67C52] mb-3">Próximos Passos</h2>
              <div className="space-y-3 text-[#8B7355] text-sm">
                {isPix && currentStatus !== "paid" && (
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#A67C52] text-white flex items-center justify-center flex-shrink-0 mt-0.5 text-xs">1</div>
                    <p><strong>Pague o PIX</strong> usando o QR Code ou código acima</p>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#A67C52] text-white flex items-center justify-center flex-shrink-0 mt-0.5 text-xs">
                    {isPix && currentStatus !== "paid" ? "2" : "1"}
                  </div>
                  <p><strong>Produção:</strong> Após a confirmação do pagamento, seu pedido entra em produção</p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#A67C52] text-white flex items-center justify-center flex-shrink-0 mt-0.5 text-xs">
                    {isPix && currentStatus !== "paid" ? "3" : "2"}
                  </div>
                  <p><strong>Envio:</strong> Você receberá o código de rastreio assim que o pedido for enviado</p>
                </div>
              </div>
            </div>

            <div className="pt-4 space-y-3">
              <Button
                onClick={() => setLocation("/meus-pedidos")}
                className="w-full bg-[#A67C52] hover:bg-[#8B6342] text-white py-5 text-base rounded-full shadow-lg hover:shadow-xl transition-all"
              >
                <Package className="w-5 h-5 mr-2" />
                Ver Meus Pedidos
              </Button>

              <Button
                onClick={() => setLocation("/")}
                variant="outline"
                className="w-full border-[#D4B5A0] text-[#A67C52] hover:bg-[#FAF7F5] py-5 text-base rounded-full"
              >
                Voltar para Home
              </Button>
            </div>

            <div className="mt-4 pt-4 border-t border-[#E8DDD5] text-sm text-[#8B7355]">
              <p>💝 Obrigado por comprar na Mahalo Personalizado!</p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
