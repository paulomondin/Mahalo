import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCart } from "@/contexts/CartContext";
import { ShoppingBag, Tag, MapPin, CreditCard, QrCode, ChevronRight, ChevronLeft, Check, Store, Truck } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

type Step = "address" | "payment" | "confirm";
type PaymentMethod = "PIX" | "CREDIT_CARD";

export default function Checkout() {
  const [, setLocation] = useLocation();
  const { items, totalPrice, totalItems, clearCart } = useCart();
  const { user, isAuthenticated } = useAuth();
  const [step, setStep] = useState<Step>("address");
  const [isProcessing, setIsProcessing] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [shippingOptions, setShippingOptions] = useState<any[]>([]);
  const [selectedShipping, setSelectedShipping] = useState<any>(null);
  const [isCalculatingShipping, setIsCalculatingShipping] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("PIX");
  const [isFetchingAddress, setIsFetchingAddress] = useState(false);
  const [savedAddressLoaded, setSavedAddressLoaded] = useState(false);
  const [usingSavedAddress, setUsingSavedAddress] = useState(false);
  // Controla se o CEP foi digitado manualmente (para evitar sobrescrever endereço do histórico)
  const [cepManuallyTyped, setCepManuallyTyped] = useState(false);
  const [deliveryType, setDeliveryType] = useState<"shipping" | "pickup">("shipping");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    cpf: "",
    zipCode: "",
    address: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "",
    state: "",
  });

  const [cardData, setCardData] = useState({
    number: "",
    holderName: "",
    expMonth: "",
    expYear: "",
    cvv: "",
  });
  const [installments, setInstallments] = useState(1);

  // Buscar a public key do PagBank para criptografia do cartão de crédito
  const { data: pagbankKeyData } = trpc.pagbank.publicKey.useQuery(undefined, {
    enabled: paymentMethod === "CREDIT_CARD",
    staleTime: 5 * 60 * 1000, // cache de 5 minutos
  });

  // Buscar endereço automaticamente ao digitar CEP (apenas quando o usuário digitar manualmente)
  useEffect(() => {
    const cep = formData.zipCode.replace(/\D/g, "");
    if (cep.length === 8 && cepManuallyTyped) {
      setIsFetchingAddress(true);
      fetch(`https://brasilapi.com.br/api/cep/v1/${cep}`)
        .then((r) => r.json())
        .then((data) => {
          if (data.cep) {
            setFormData((prev) => ({
              ...prev,
              address: data.street || prev.address,
              neighborhood: data.neighborhood || prev.neighborhood,
              city: data.city || prev.city,
              state: data.state || prev.state,
            }));
          }
        })
        .catch(() => {})
        .finally(() => setIsFetchingAddress(false));
    }
  }, [formData.zipCode, cepManuallyTyped]);

  // Buscar último endereço do cliente (apenas quando autenticado)
  const { data: lastAddress } = trpc.orders.lastAddress.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  // Pré-preencher formulário com último endereço ao carregar
  useEffect(() => {
    if (lastAddress && !savedAddressLoaded) {
      setSavedAddressLoaded(true);
      setUsingSavedAddress(true);
      // Não marcar como digitado manualmente para não disparar busca de CEP e sobrescrever dados
      setCepManuallyTyped(false);
      setFormData({
        name: lastAddress.name || "",
        email: lastAddress.email || "",
        phone: lastAddress.phone || "",
        cpf: lastAddress.cpf || "",
        zipCode: lastAddress.zipCode || "",
        address: lastAddress.address || "",
        number: lastAddress.number || "",
        complement: lastAddress.complement || "",
        neighborhood: lastAddress.neighborhood || "",
        city: lastAddress.city || "",
        state: lastAddress.state || "",
      });
    }
  }, [lastAddress, savedAddressLoaded]);

  const validateCoupon = trpc.coupons.validate.useMutation({
    onSuccess: (data) => {
      setAppliedCoupon(data);
      toast.success(`Cupom aplicado! Desconto: ${data.discountType === "percentage" ? data.discountValue + "%" : "R$ " + (data.discountValue / 100).toFixed(2)}`);
      setIsValidatingCoupon(false);
    },
    onError: (error) => {
      toast.error(error.message);
      setIsValidatingCoupon(false);
    },
  });

  const calculateShipping = trpc.shipping.calculate.useMutation({
    onSuccess: (data) => {
      setShippingOptions(data.options);
      if (data.options.length > 0) setSelectedShipping(data.options[0]);
      setIsCalculatingShipping(false);
      toast.success("Frete calculado com sucesso!");
    },
    onError: (error) => {
      toast.error(error.message);
      setIsCalculatingShipping(false);
    },
  });

  const subtotal = totalPrice;
  const discount = appliedCoupon ? appliedCoupon.discount / 100 : 0;
  const shippingCost = deliveryType === "pickup" ? 0 : (selectedShipping ? selectedShipping.price / 100 : 0);
  const finalTotal = subtotal - discount + shippingCost;

  // Calcular prazo máximo de produção entre os itens do carrinho
  const maxProductionDays = items.reduce((max, item) => Math.max(max, item.productionDays || 0), 0);
  const pickupReadyDate = (() => {
    if (maxProductionDays === 0) return null;
    const date = new Date();
    let daysAdded = 0;
    while (daysAdded < maxProductionDays) {
      date.setDate(date.getDate() + 1);
      const day = date.getDay();
      if (day !== 0 && day !== 6) daysAdded++; // pular fins de semana
    }
    return date.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
  })();

  const checkout = trpc.orders.checkout.useMutation({
    onSuccess: (data) => {
      toast.success("Pedido realizado com sucesso!");
      clearCart();
      setIsProcessing(false);
      setLocation(`/pedido-sucesso?id=${data.orderId}&number=${data.orderNumber}&method=${paymentMethod}`);
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao processar pagamento");
      setIsProcessing(false);
    },
  });

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAF7F5]">
        <Header />
        <main className="flex-1 flex items-center justify-center py-16">
          <div className="text-center space-y-6">
            <ShoppingBag className="w-24 h-24 text-[#D4B5A0] mx-auto" />
            <h1 className="text-3xl font-semibold text-[#A67C52]">Seu carrinho está vazio</h1>
            <Button onClick={() => setLocation("/produtos")} className="bg-[#A67C52] hover:bg-[#8B6342] text-white px-8 py-6 text-lg rounded-full">
              Ver Produtos
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const formatCpf = (value: string): string => {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
  };

  const formatPhone = (value: string): string => {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    if (digits.length <= 2) return digits.length ? `(${digits}` : "";
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    // Se o usuário digitar no campo CEP, marcar como digitado manualmente
    if (name === "zipCode") {
      setCepManuallyTyped(true);
    }
    let formatted = value;
    if (name === "cpf") formatted = formatCpf(value);
    if (name === "phone") formatted = formatPhone(value);
    setFormData({ ...formData, [name]: formatted });
  };

  const handleCardChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCardData({ ...cardData, [e.target.name]: e.target.value });
  };

  const handleApplyCoupon = () => {
    if (!couponCode.trim()) { toast.error("Digite um código de cupom"); return; }
    setIsValidatingCoupon(true);
    validateCoupon.mutate({ code: couponCode, subtotal: Math.floor(totalPrice * 100) });
  };

  const handleCalculateShipping = () => {
    const cep = formData.zipCode.replace(/\D/g, "");
    if (cep.length !== 8) { toast.error("Digite um CEP válido"); return; }
    setIsCalculatingShipping(true);
    const weightGrams = items.reduce((t, i) => t + ((i.weight && i.weight > 0 ? i.weight : 500) * i.quantity), 0);
    calculateShipping.mutate({ zipCode: cep, weightGrams, subtotal: Math.floor(totalPrice * 100) });
  };

  const handleNextStep = () => {
    if (step === "address") {
      const emailToUse = user?.email || formData.email;
      if (!formData.name || !emailToUse || !formData.phone) {
        toast.error("Preencha todos os campos obrigatórios");
        return;
      }
      if (deliveryType === "shipping") {
        if (!formData.zipCode || !formData.address || !formData.number ||
            !formData.neighborhood || !formData.city || !formData.state) {
          toast.error("Preencha todos os campos de endereço de entrega");
          return;
        }
        if (!selectedShipping) {
          toast.error("Calcule e selecione uma opção de frete");
          return;
        }
      }
      const cpfDigits = formData.cpf.replace(/\D/g, "");
      if (cpfDigits.length !== 11 && cpfDigits.length !== 14) {
        toast.error("Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido");
        return;
      }
      setStep("payment");
    } else if (step === "payment") {
      if (paymentMethod === "CREDIT_CARD") {
        if (!cardData.number || !cardData.holderName || !cardData.expMonth || !cardData.expYear || !cardData.cvv) {
          toast.error("Preencha todos os dados do cartão");
          return;
        }
      }
      setStep("confirm");
    }
  };

  const handleSubmit = async () => {
    // Validar valor mínimo para cartão (PagBank exige mínimo de R$ 1,00)
    if (paymentMethod === "CREDIT_CARD") {
      const totalCents = Math.round(finalTotal * 100);
      if (totalCents < 100) {
        toast.error("O valor mínimo para pagamento com cartão é R$ 1,00. Use PIX para valores menores.");
        return;
      }
    }
    setIsProcessing(true);

    // Criptografar dados do cartão usando o SDK PagSeguro antes de enviar
    let encryptedCardData: { encrypted: string; holderName: string } | undefined;

    if (paymentMethod === "CREDIT_CARD") {
      try {
        const publicKey = pagbankKeyData?.publicKey;
        if (!publicKey) {
          toast.error("Não foi possível obter a chave de criptografia. Tente novamente.");
          setIsProcessing(false);
          return;
        }
        // @ts-ignore - PagSeguro SDK carregado via script no index.html
        const PagSeguro = (window as any).PagSeguro;
        if (!PagSeguro) {
          toast.error("SDK de pagamento não carregado. Recarregue a página.");
          setIsProcessing(false);
          return;
        }
        const card = PagSeguro.encryptCard({
          publicKey,
          holder: cardData.holderName,
          number: cardData.number.replace(/\s/g, ""),
          expMonth: cardData.expMonth,
          expYear: cardData.expYear,
          securityCode: cardData.cvv,
        });
        if (card.hasErrors) {
          const errorMessages: Record<string, string> = {
            INVALID_NUMBER: "Número do cartão inválido",
            INVALID_SECURITY_CODE: "CVV inválido",
            INVALID_EXPIRATION_MONTH: "Mês de validade inválido",
            INVALID_EXPIRATION_YEAR: "Ano de validade inválido",
            INVALID_PUBLIC_KEY: "Erro na chave de criptografia",
            INVALID_HOLDER: "Nome do titular inválido",
          };
          const msg = card.errors.map((e: any) => errorMessages[e.code] || e.message).join(", ");
          toast.error(`Dados do cartão inválidos: ${msg}`);
          setIsProcessing(false);
          return;
        }
        encryptedCardData = { encrypted: card.encryptedCard, holderName: cardData.holderName };
      } catch (err) {
        toast.error("Erro ao criptografar dados do cartão. Tente novamente.");
        setIsProcessing(false);
        return;
      }
    }

    const emailToUse = user?.email || formData.email;
    checkout.mutate({
      items: items.map((item) => ({
        productId: item.id,
        productName: item.name,
        productImage: item.imageUrl,
        quantity: item.quantity,
        price: Math.round(item.price * 100),
        customization: item.customization ? JSON.stringify(item.customization) : undefined,
      })),
      shipping: {
        name: formData.name,
        email: emailToUse,
        phone: formData.phone.replace(/\D/g, ""),
        cpf: formData.cpf.replace(/\D/g, ""),
        address: deliveryType === "pickup" ? "Retirada na Loja" : formData.address,
        number: deliveryType === "pickup" ? "0" : formData.number,
        complement: deliveryType === "pickup" ? "" : formData.complement,
        neighborhood: deliveryType === "pickup" ? "Centro" : formData.neighborhood,
        city: deliveryType === "pickup" ? "Sertaozinho" : formData.city,
        state: deliveryType === "pickup" ? "SP" : formData.state,
        zipCode: deliveryType === "pickup" ? "14160000" : formData.zipCode,
        method: deliveryType === "pickup" ? "Retirada na Loja" : selectedShipping!.name,
        cost: deliveryType === "pickup" ? 0 : selectedShipping!.price,
        pickupInStore: deliveryType === "pickup",
      },
      payment: {
        method: paymentMethod,
        installments: paymentMethod === "CREDIT_CARD" ? installments : 1,
        encryptedCard: encryptedCardData,
      },
      subtotal: Math.round(subtotal * 100),
      discount: Math.round(discount * 100),
      couponCode: appliedCoupon?.code,
      total: Math.round(finalTotal * 100),
    });
  };

  // Indicador de etapas
  const steps = [
    { id: "address", label: "Entrega", icon: MapPin },
    { id: "payment", label: "Pagamento", icon: CreditCard },
    { id: "confirm", label: "Confirmar", icon: Check },
  ];
  const currentStepIndex = steps.findIndex((s) => s.id === step);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F5]">
      <Header />

      <main className="flex-1 py-8 md:py-12">
        <div className="container mx-auto px-4 max-w-5xl">
          <h1 className="text-2xl md:text-3xl font-semibold text-[#A67C52] mb-6 text-center">
            Finalizar Compra
          </h1>

          {/* Indicador de Etapas */}
          <div className="flex items-center justify-center mb-8">
            {steps.map((s, i) => {
              const Icon = s.icon;
              const isActive = s.id === step;
              const isDone = i < currentStepIndex;
              return (
                <div key={s.id} className="flex items-center">
                  <div className={`flex flex-col items-center gap-1`}>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                      isDone ? "bg-[#A67C52] border-[#A67C52] text-white" :
                      isActive ? "bg-white border-[#A67C52] text-[#A67C52]" :
                      "bg-white border-gray-300 text-gray-400"
                    }`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className={`text-xs font-medium ${isActive ? "text-[#A67C52]" : isDone ? "text-[#A67C52]" : "text-gray-400"}`}>
                      {s.label}
                    </span>
                  </div>
                  {i < steps.length - 1 && (
                    <div className={`w-16 md:w-24 h-0.5 mx-2 mb-5 ${i < currentStepIndex ? "bg-[#A67C52]" : "bg-gray-200"}`} />
                  )}
                </div>
              );
            })}
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Coluna Principal */}
            <div className="md:col-span-2 space-y-4">

              {/* ETAPA 1: Endereço */}
              {step === "address" && (
                <div className="bg-white rounded-2xl p-6 shadow-md space-y-5">
                  <h2 className="text-xl font-semibold text-[#A67C52] flex items-center gap-2">
                    <MapPin className="w-5 h-5" /> Dados de Entrega
                  </h2>

                  {/* Seleção: Envio ou Retirada na Loja */}
                  <div className="grid grid-cols-2 gap-3">
                    <button type="button" onClick={() => { setDeliveryType("shipping"); setSelectedShipping(null); setShippingOptions([]); }}
                      className={`border-2 rounded-xl p-4 flex flex-col items-center gap-2 transition-all ${
                        deliveryType === "shipping" ? "border-[#A67C52] bg-[#FAF7F5]" : "border-gray-200 hover:border-[#D4B5A0]"
                      }`}>
                      <Truck className={`w-7 h-7 ${deliveryType === "shipping" ? "text-[#A67C52]" : "text-gray-400"}`} />
                      <span className={`font-semibold text-sm ${deliveryType === "shipping" ? "text-[#A67C52]" : "text-gray-500"}`}>Receber em Casa</span>
                      <span className="text-xs text-gray-400">Entrega pelos Correios</span>
                    </button>
                    <button type="button" onClick={() => { setDeliveryType("pickup"); setSelectedShipping(null); setShippingOptions([]); }}
                      className={`border-2 rounded-xl p-4 flex flex-col items-center gap-2 transition-all ${
                        deliveryType === "pickup" ? "border-[#A67C52] bg-[#FAF7F5]" : "border-gray-200 hover:border-[#D4B5A0]"
                      }`}>
                      <Store className={`w-7 h-7 ${deliveryType === "pickup" ? "text-[#A67C52]" : "text-gray-400"}`} />
                      <span className={`font-semibold text-sm ${deliveryType === "pickup" ? "text-[#A67C52]" : "text-gray-500"}`}>Retirar na Loja</span>
                      <span className="text-xs text-green-600 font-medium">Frete Grátis</span>
                    </button>
                  </div>

                  {/* Endereço da loja para retirada */}
                  {deliveryType === "pickup" && (
                    <div className="space-y-3">
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
                        <Store className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-semibold text-amber-800">Retirada na Loja — Mahalo Personalizado</p>
                          <p className="text-xs text-amber-700 mt-1">Sertãozinho — SP</p>
                          <p className="text-xs text-amber-700">Combinamos o horário de retirada pelo WhatsApp após a confirmação do pedido.</p>
                        </div>
                      </div>
                      {maxProductionDays > 0 && (
                        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
                          <span className="text-blue-600 text-lg flex-shrink-0">⏰</span>
                          <div>
                            <p className="text-sm font-semibold text-blue-800">Prazo de Produção</p>
                            <p className="text-xs text-blue-700 mt-1">
                              Seu pedido estará pronto em até <strong>{maxProductionDays} dias úteis</strong>.
                              {pickupReadyDate && <> Previsão de retirada: <strong>{pickupReadyDate}</strong>.</>}
                            </p>
                            <p className="text-xs text-blue-600 mt-1">Você será avisado pelo WhatsApp quando estiver pronto.</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  {usingSavedAddress && lastAddress && (
                    <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-green-800">Endereço da última compra pré-preenchido</p>
                        <p className="text-xs text-green-700 mt-1">{lastAddress.address}, {lastAddress.number} — {lastAddress.city}/{lastAddress.state}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setUsingSavedAddress(false);
                          setFormData({ name: "", email: "", phone: "", cpf: "", zipCode: "", address: "", number: "", complement: "", neighborhood: "", city: "", state: "" });
                        }}
                        className="text-xs text-green-700 underline whitespace-nowrap hover:text-green-900"
                      >
                        Usar outro endereço
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <Label className="text-[#6B5744]">Nome Completo *</Label>
                      <Input name="name" value={formData.name} onChange={handleInputChange}
                        placeholder="Seu nome completo" className="mt-1 border-[#D4B5A0] focus:border-[#A67C52]" />
                    </div>
                    {/* E-mail: oculto se usuário logado, exibido se não logado */}
                    {!user && (
                    <div>
                      <Label className="text-[#6B5744]">E-mail *</Label>
                      <Input name="email" type="email" value={formData.email} onChange={handleInputChange}
                        placeholder="seu@email.com" className="mt-1 border-[#D4B5A0] focus:border-[#A67C52]" />
                    </div>
                    )}
                    {user && (
                    <div>
                      <Label className="text-[#6B5744]">E-mail</Label>
                      <div className="mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-md text-sm text-gray-600">
                        {user.email}
                      </div>
                    </div>
                    )}
                    <div>
                      <Label className="text-[#6B5744]">Telefone *</Label>
                      <Input name="phone" type="tel" value={formData.phone} onChange={handleInputChange}
                        placeholder="(11) 99999-9999" maxLength={15} inputMode="numeric" className="mt-1 border-[#D4B5A0] focus:border-[#A67C52]" />
                    </div>
                    <div>
                      <Label className="text-[#6B5744]">CPF *</Label>
                      <Input name="cpf" value={formData.cpf} onChange={handleInputChange}
                        placeholder="000.000.000-00" maxLength={14} inputMode="numeric" className="mt-1 border-[#D4B5A0] focus:border-[#A67C52]" />
                    </div>
                  </div>

                  {deliveryType === "shipping" && (<div className="border-t border-[#E8DDD5] pt-4 space-y-4">
                    <h3 className="text-base font-semibold text-[#A67C52]">Endereço de Entrega</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <Label className="text-[#6B5744]">CEP *</Label>
                        <div className="relative">
                          <Input name="zipCode" value={formData.zipCode} onChange={handleInputChange}
                            placeholder="00000-000" maxLength={9}
                            className="mt-1 border-[#D4B5A0] focus:border-[#A67C52]" />
                          {isFetchingAddress && (
                            <span className="absolute right-2 top-3 text-xs text-[#A67C52]">buscando...</span>
                          )}
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <Label className="text-[#6B5744]">Rua / Avenida *</Label>
                        <Input name="address" value={formData.address} onChange={handleInputChange}
                          placeholder="Rua, Avenida..." className="mt-1 border-[#D4B5A0] focus:border-[#A67C52]" />
                      </div>
                      <div>
                        <Label className="text-[#6B5744]">Número *</Label>
                        <Input name="number" value={formData.number} onChange={handleInputChange}
                          placeholder="123" className="mt-1 border-[#D4B5A0] focus:border-[#A67C52]" />
                      </div>
                      <div>
                        <Label className="text-[#6B5744]">Complemento</Label>
                        <Input name="complement" value={formData.complement} onChange={handleInputChange}
                          placeholder="Apto, Bloco..." className="mt-1 border-[#D4B5A0] focus:border-[#A67C52]" />
                      </div>
                      <div>
                        <Label className="text-[#6B5744]">Bairro *</Label>
                        <Input name="neighborhood" value={formData.neighborhood} onChange={handleInputChange}
                          placeholder="Centro" className="mt-1 border-[#D4B5A0] focus:border-[#A67C52]" />
                      </div>
                      <div>
                        <Label className="text-[#6B5744]">Cidade *</Label>
                        <Input name="city" value={formData.city} onChange={handleInputChange}
                          placeholder="São Paulo" className="mt-1 border-[#D4B5A0] focus:border-[#A67C52]" />
                      </div>
                      <div>
                        <Label className="text-[#6B5744]">Estado *</Label>
                        <Input name="state" value={formData.state} onChange={handleInputChange}
                          placeholder="SP" maxLength={2} className="mt-1 border-[#D4B5A0] focus:border-[#A67C52]" />
                      </div>
                    </div>
                  </div>)}

                  {/* Cálculo de Frete — apenas para envio */}
                  {deliveryType === "shipping" && (<div className="border-t border-[#E8DDD5] pt-4">
                    <h3 className="text-base font-semibold text-[#A67C52] mb-3">Opções de Frete</h3>
                    <Button type="button" onClick={handleCalculateShipping} disabled={isCalculatingShipping}
                      className="bg-[#8B7355] hover:bg-[#6d5942] text-white w-full sm:w-auto">
                      {isCalculatingShipping ? "Calculando..." : "Calcular Frete"}
                    </Button>
                    {shippingOptions.length > 0 && (
                      <div className="space-y-2 mt-4">
                        {shippingOptions.map((option) => (
                          <div key={option.id} onClick={() => setSelectedShipping(option)}
                            className={`border rounded-xl p-3 cursor-pointer transition-all flex items-center justify-between ${
                              selectedShipping?.id === option.id
                                ? "border-[#A67C52] bg-[#FAF7F5]"
                                : "border-[#E8DDD5] hover:border-[#D4B5A0]"
                            }`}>
                            <div className="flex items-center gap-3">
                              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                                selectedShipping?.id === option.id ? "border-[#A67C52]" : "border-gray-300"
                              }`}>
                                {selectedShipping?.id === option.id && <div className="w-2 h-2 rounded-full bg-[#A67C52]" />}
                              </div>
                              <div>
                                <p className="font-medium text-[#6B5744] text-sm">{option.name}</p>
                                <p className="text-xs text-[#8B7355]">Até {option.estimatedDays} dias úteis</p>
                              </div>
                            </div>
                            <span className={`font-bold text-sm ${option.isFree ? "text-green-600" : "text-[#A67C52]"}`}>
                              {option.isFree ? "GRÁTIS" : `R$ ${(option.price / 100).toFixed(2)}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>)}

                  <Button onClick={handleNextStep}
                    className="w-full bg-[#A67C52] hover:bg-[#8B6342] text-white py-5 text-base rounded-full flex items-center justify-center gap-2">
                    Continuar para Pagamento <ChevronRight className="w-5 h-5" />
                  </Button>
                </div>
              )}

              {/* ETAPA 2: Forma de Pagamento */}
              {step === "payment" && (
                <div className="bg-white rounded-2xl p-6 shadow-md space-y-5">
                  <h2 className="text-xl font-semibold text-[#A67C52] flex items-center gap-2">
                    <CreditCard className="w-5 h-5" /> Forma de Pagamento
                  </h2>

                  {/* Seleção do método */}
                  <div className="grid grid-cols-3 gap-3">
                    <button type="button" onClick={() => setPaymentMethod("PIX")}
                      className={`border-2 rounded-xl p-4 flex flex-col items-center gap-2 transition-all ${
                        paymentMethod === "PIX" ? "border-[#A67C52] bg-[#FAF7F5]" : "border-gray-200 hover:border-[#D4B5A0]"
                      }`}>
                      <QrCode className={`w-8 h-8 ${paymentMethod === "PIX" ? "text-[#A67C52]" : "text-gray-400"}`} />
                      <span className={`font-semibold text-sm ${paymentMethod === "PIX" ? "text-[#A67C52]" : "text-gray-500"}`}>PIX</span>
                      <span className="text-xs text-green-600 font-medium">Aprovação imediata</span>
                    </button>
                    <button type="button" onClick={() => setPaymentMethod("CREDIT_CARD")}
                      className={`border-2 rounded-xl p-4 flex flex-col items-center gap-2 transition-all ${
                        paymentMethod === "CREDIT_CARD" ? "border-[#A67C52] bg-[#FAF7F5]" : "border-gray-200 hover:border-[#D4B5A0]"
                      }`}>
                      <CreditCard className={`w-8 h-8 ${paymentMethod === "CREDIT_CARD" ? "text-[#A67C52]" : "text-gray-400"}`} />
                      <span className={`font-semibold text-sm ${paymentMethod === "CREDIT_CARD" ? "text-[#A67C52]" : "text-gray-500"}`}>Crédito</span>
                      <span className="text-xs text-gray-400">Em até 3x sem juros</span>
                    </button>
                  </div>

                  {/* Detalhes do PIX */}
                  {paymentMethod === "PIX" && (
                    <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center space-y-2">
                      <QrCode className="w-10 h-10 text-green-600 mx-auto" />
                      <p className="font-semibold text-green-800">Pagamento via PIX</p>
                      <p className="text-sm text-green-700">
                        Após confirmar o pedido, você receberá o QR Code e o código PIX para pagamento.
                        O pedido é confirmado automaticamente após o pagamento.
                      </p>
                    </div>
                  )}

                  {/* Formulário do Cartão de Crédito */}
                  {paymentMethod === "CREDIT_CARD" && (
                    <div className="space-y-4">
                      <div>
                        <Label className="text-[#6B5744]">Número do Cartão *</Label>
                        <Input name="number" value={cardData.number} onChange={handleCardChange}
                          placeholder="0000 0000 0000 0000" maxLength={19}
                          className="mt-1 border-[#D4B5A0] focus:border-[#A67C52] font-mono" />
                      </div>
                      <div>
                        <Label className="text-[#6B5744]">Nome no Cartão *</Label>
                        <Input name="holderName" value={cardData.holderName} onChange={handleCardChange}
                          placeholder="NOME COMO NO CARTÃO"
                          className="mt-1 border-[#D4B5A0] focus:border-[#A67C52] uppercase" />
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <Label className="text-[#6B5744]">Mês *</Label>
                          <Input name="expMonth" value={cardData.expMonth} onChange={handleCardChange}
                            placeholder="MM" maxLength={2}
                            className="mt-1 border-[#D4B5A0] focus:border-[#A67C52]" />
                        </div>
                        <div>
                          <Label className="text-[#6B5744]">Ano *</Label>
                          <Input name="expYear" value={cardData.expYear} onChange={handleCardChange}
                            placeholder="AAAA" maxLength={4}
                            className="mt-1 border-[#D4B5A0] focus:border-[#A67C52]" />
                        </div>
                        <div>
                          <Label className="text-[#6B5744]">CVV *</Label>
                          <Input name="cvv" value={cardData.cvv} onChange={handleCardChange}
                            placeholder="123" maxLength={4} type="password"
                            className="mt-1 border-[#D4B5A0] focus:border-[#A67C52]" />
                        </div>
                      </div>
                      {/* Parcelas — apenas para crédito */}
                      {paymentMethod === "CREDIT_CARD" && (
                      <div>
                        <Label className="text-[#6B5744]">Parcelas *</Label>
                        <select
                          value={installments}
                          onChange={(e) => setInstallments(Number(e.target.value))}
                          className="mt-1 w-full border border-[#D4B5A0] rounded-md px-3 py-2 text-sm text-[#6B5744] bg-white focus:outline-none focus:border-[#A67C52] focus:ring-1 focus:ring-[#A67C52]"
                        >
                          {Array.from({ length: 3 }, (_, i) => i + 1).map((n) => {
                            const installmentValue = finalTotal / n;
                            return (
                              <option key={n} value={n}>
                                {n}x de R$ {installmentValue.toFixed(2).replace(".", ",")}{n === 1 ? " à vista" : " sem juros"}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                      )}

                    </div>
                  )}

                  <div className="flex gap-3">
                    <Button type="button" variant="outline" onClick={() => setStep("address")}
                      className="flex-1 border-[#D4B5A0] text-[#8B7355] py-5 rounded-full flex items-center justify-center gap-2">
                      <ChevronLeft className="w-4 h-4" /> Voltar
                    </Button>
                    <Button onClick={handleNextStep}
                      className="flex-1 bg-[#A67C52] hover:bg-[#8B6342] text-white py-5 rounded-full flex items-center justify-center gap-2">
                      Revisar Pedido <ChevronRight className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              )}

              {/* ETAPA 3: Confirmação */}
              {step === "confirm" && (
                <div className="bg-white rounded-2xl p-6 shadow-md space-y-5">
                  <h2 className="text-xl font-semibold text-[#A67C52] flex items-center gap-2">
                    <Check className="w-5 h-5" /> Confirmar Pedido
                  </h2>

                  {/* Resumo do Endereço */}
                  <div className="bg-[#FAF7F5] rounded-xl p-4 space-y-1">
                    <p className="text-sm font-semibold text-[#A67C52] flex items-center gap-2 mb-2">
                      <MapPin className="w-4 h-4" /> Entrega para
                    </p>
                    <p className="text-sm text-[#6B5744] font-medium">{formData.name}</p>
                    <p className="text-sm text-[#8B7355]">{formData.address}, {formData.number}{formData.complement ? ` - ${formData.complement}` : ""}</p>
                    <p className="text-sm text-[#8B7355]">{formData.neighborhood} — {formData.city}/{formData.state} — CEP {formData.zipCode}</p>
                    {selectedShipping && (
                      <p className="text-sm text-[#8B7355] mt-1">
                        Frete: <span className="font-medium text-[#A67C52]">{selectedShipping.name}</span> — em até {selectedShipping.estimatedDays} dias úteis
                      </p>
                    )}
                  </div>

                  {/* Resumo do Pagamento */}
                  <div className="bg-[#FAF7F5] rounded-xl p-4">
                    <p className="text-sm font-semibold text-[#A67C52] flex items-center gap-2 mb-2">
                      <CreditCard className="w-4 h-4" /> Forma de Pagamento
                    </p>
                    {paymentMethod === "PIX" ? (
                      <p className="text-sm text-[#6B5744] flex items-center gap-2">
                        <QrCode className="w-4 h-4 text-green-600" /> PIX — QR Code gerado após confirmação
                      </p>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-sm text-[#6B5744]">
                          Cartão de Crédito — **** **** **** {cardData.number.slice(-4)}
                        </p>
                        <p className="text-sm font-semibold text-[#A67C52]">
                          {installments}x de R$ {(finalTotal / installments).toFixed(2).replace(".", ",")}{installments === 1 ? " à vista" : " sem juros"}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-3">
                    <Button type="button" variant="outline" onClick={() => setStep("payment")}
                      className="flex-1 border-[#D4B5A0] text-[#8B7355] py-5 rounded-full flex items-center justify-center gap-2">
                      <ChevronLeft className="w-4 h-4" /> Voltar
                    </Button>
                    <Button onClick={handleSubmit} disabled={isProcessing}
                      className="flex-1 bg-[#A67C52] hover:bg-[#8B6342] text-white py-5 rounded-full disabled:opacity-50">
                      {isProcessing ? "Processando..." : `Pagar R$ ${finalTotal.toFixed(2)}`}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Resumo do Pedido (coluna lateral) */}
            <div className="md:col-span-1">
              <div className="bg-white rounded-2xl p-5 shadow-md sticky top-4 space-y-4">
                <h2 className="text-lg font-semibold text-[#A67C52]">Resumo</h2>

                {/* Produtos */}
                <div className="space-y-3 max-h-48 overflow-y-auto">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-3 pb-3 border-b border-[#E8DDD5] last:border-0">
                      <img src={item.imageUrl} alt={item.name} className="w-14 h-14 object-cover rounded-lg flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-[#6B5744] line-clamp-2">{item.name}</p>
                        <p className="text-xs text-[#8B7355]">{item.quantity}x R$ {item.price.toFixed(2)}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Cupom */}
                {step === "address" && (
                  <div className="border-t border-[#E8DDD5] pt-3">
                    {!appliedCoupon ? (
                      <div className="space-y-2">
                        <Label className="text-[#6B5744] text-xs flex items-center gap-1">
                          <Tag className="w-3 h-3" /> Cupom de Desconto
                        </Label>
                        <div className="flex gap-2">
                          <Input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                            placeholder="Código" className="border-[#D4B5A0] text-sm h-8" />
                          <Button type="button" onClick={handleApplyCoupon} disabled={isValidatingCoupon}
                            className="bg-[#8B7355] hover:bg-[#6d5942] text-xs h-8 px-3">
                            {isValidatingCoupon ? "..." : "Aplicar"}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-2 flex items-center justify-between">
                        <p className="text-xs font-medium text-green-800">Cupom: {appliedCoupon.code}</p>
                        <button onClick={() => { setAppliedCoupon(null); setCouponCode(""); }}
                          className="text-xs text-red-500 hover:text-red-700">Remover</button>
                      </div>
                    )}
                  </div>
                )}

                {/* Totais */}
                <div className="border-t border-[#E8DDD5] pt-3 space-y-2 text-sm">
                  <div className="flex justify-between text-[#6B5744]">
                    <span>Produtos ({totalItems})</span>
                    <span>R$ {subtotal.toFixed(2)}</span>
                  </div>
                  {appliedCoupon && (
                    <div className="flex justify-between text-green-600">
                      <span>Desconto</span>
                      <span>- R$ {discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#6B5744]">
                    <span>Frete</span>
                    {selectedShipping ? (
                      selectedShipping.isFree
                        ? <span className="text-green-600 font-medium">GRÁTIS</span>
                        : <span>R$ {shippingCost.toFixed(2)}</span>
                    ) : (
                      <span className="text-[#8B7355] text-xs">A calcular</span>
                    )}
                  </div>
                  <div className="border-t border-[#E8DDD5] pt-2 flex justify-between items-baseline">
                    <span className="font-semibold text-[#6B5744]">Total</span>
                    <span className="text-2xl font-bold text-[#A67C52]">R$ {finalTotal.toFixed(2)}</span>
                  </div>
                </div>

                <div className="border-t border-[#E8DDD5] pt-3 space-y-1 text-xs text-[#8B7355]">
                  <p>🔒 Pagamento seguro via PagBank</p>
                  <p>📦 Entrega garantida</p>
                  <p>💝 Embalagem especial</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
