import { Link } from "wouter";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Clock, CheckCircle, Truck, XCircle, History } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Breadcrumbs from "@/components/Breadcrumbs";

const statusConfig = {
  pending: { label: "Pendente", icon: Clock, color: "text-yellow-600" },
  paid: { label: "Pago", icon: CheckCircle, color: "text-green-600" },
  processing: { label: "Processando", icon: Package, color: "text-blue-600" },
  shipped: { label: "Enviado", icon: Truck, color: "text-purple-600" },
  delivered: { label: "Entregue", icon: CheckCircle, color: "text-green-700" },
  cancelled: { label: "Cancelado", icon: XCircle, color: "text-red-600" },
};

export default function MyOrders() {
  const { data: orders, isLoading } = trpc.orders.myOrders.useQuery();
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  
  const { data: statusHistory } = trpc.orders.getStatusHistory.useQuery(
    { orderId: selectedOrderId! },
    { enabled: !!selectedOrderId }
  );
  
  const handleViewHistory = (orderId: number) => {
    setSelectedOrderId(orderId);
    setShowHistoryModal(true);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando pedidos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <div className="bg-gradient-to-r from-[#D4B5A0] to-[#C9A88F] py-12">
        <div className="container">
          <h1 className="text-4xl font-bold text-white mb-2">Meus Pedidos</h1>
          <p className="text-white/90">Acompanhe o status dos seus pedidos</p>
        </div>
      </div>

      <div className="container py-12">
        <Breadcrumbs items={[{ label: "Meus Pedidos" }]} />

        {!orders || orders.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Package className="w-16 h-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">Nenhum pedido encontrado</h3>
              <p className="text-muted-foreground mb-6">Você ainda não fez nenhum pedido.</p>
              <Link href="/produtos">
                <Button>Ver Produtos</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const status = statusConfig[order.status as keyof typeof statusConfig];
              const StatusIcon = status.icon;

              return (
                <Card key={order.id} className="overflow-hidden">
                  <CardHeader className="bg-muted/50">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <CardTitle className="text-lg">Pedido #{order.orderNumber}</CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">
                          {new Date(order.createdAt).toLocaleDateString("pt-BR", {
                            day: "2-digit",
                            month: "long",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusIcon className={`w-5 h-5 ${status.color}`} />
                        <span className={`font-medium ${status.color}`}>{status.label}</span>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-6">
                    {/* Itens do Pedido */}
                    <div className="space-y-4 mb-6">
                      {order.items.map((item) => {
                        let customization = null;
                        if (item.customization) {
                          try {
                            customization = JSON.parse(item.customization);
                          } catch (e) {
                            // Ignore parse error
                          }
                        }

                        return (
                          <div key={item.id} className="flex gap-4">
                            {item.productImage && (
                              <img
                                src={item.productImage}
                                alt={item.productName}
                                className="w-20 h-20 object-cover rounded"
                              />
                            )}
                            <div className="flex-1">
                              <h4 className="font-medium">{item.productName}</h4>
                              <p className="text-sm text-muted-foreground">
                                Quantidade: {item.quantity}
                              </p>
                              <p className="text-sm font-medium">
                                R$ {(item.price / 100).toFixed(2)} cada
                              </p>
                              {customization && (
                                <div className="mt-2 p-2 bg-muted/50 rounded text-sm">
                                  <p className="font-medium mb-1">Personalização:</p>
                                  {customization.text && (
                                    <p>Texto: {customization.text}</p>
                                  )}
                                  {customization.textColor && (
                                    <p>Cor do Texto: {customization.textColor}</p>
                                  )}
                                  {customization.productColor && (
                                    <p>Cor do Produto: {customization.productColor}</p>
                                  )}
                                  {customization.size && <p>Tamanho: {customization.size}</p>}
                                  {customization.observations && (
                                    <p>Observações: {customization.observations}</p>
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="text-right">
                              <p className="font-semibold">
                                R$ {(item.subtotal / 100).toFixed(2)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Resumo do Pedido */}
                    <div className="border-t pt-4">
                      <div className="flex justify-between mb-2">
                        <span className="text-muted-foreground">Subtotal:</span>
                        <span>R$ {(order.subtotal / 100).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between mb-2">
                        <span className="text-muted-foreground">Frete:</span>
                        <span>R$ {(order.shippingCost / 100).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-lg font-bold">
                        <span>Total:</span>
                        <span>R$ {(order.total / 100).toFixed(2)}</span>
                      </div>
                    </div>

                    {/* Endereço de Entrega */}
                    <div className="border-t mt-4 pt-4">
                      <h4 className="font-medium mb-2">Endereço de Entrega:</h4>
                      <p className="text-sm text-muted-foreground">
                        {order.shippingName}
                        <br />
                        {order.shippingAddress}
                        <br />
                        {order.shippingCity} - {order.shippingState}, {order.shippingZipCode}
                        {order.shippingPhone && (
                          <>
                            <br />
                            Tel: {order.shippingPhone}
                          </>
                        )}
                      </p>
                      {order.trackingCode && (
                        <div className="mt-3">
                          <p className="text-sm font-medium mb-1">Código de Rastreio:</p>
                          <div className="flex items-center gap-2">
                            <code className="text-sm bg-muted px-2 py-1 rounded">
                              {order.trackingCode}
                            </code>
                            <a
                              href={`https://rastreamento.correios.com.br/app/index.php?codigo=${order.trackingCode}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-primary hover:underline"
                            >
                              Rastrear nos Correios
                            </a>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Botão Ver Histórico */}
                    <div className="border-t mt-4 pt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewHistory(order.id)}
                      >
                        <History className="w-4 h-4 mr-2" />
                        Ver Histórico de Status
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal de Histórico de Status */}
      <Dialog open={showHistoryModal} onOpenChange={setShowHistoryModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Histórico de Status do Pedido</DialogTitle>
            <DialogDescription>
              Acompanhe todas as atualizações do seu pedido
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            {!statusHistory || statusHistory.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Nenhum histórico de status disponível
              </p>
            ) : (
              <div className="relative">
                {/* Timeline vertical */}
                <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />
                
                <div className="space-y-6">
                  {statusHistory.map((history, index) => {
                    const status = statusConfig[history.status as keyof typeof statusConfig];
                    const StatusIcon = status.icon;
                    const isFirst = index === 0;

                    return (
                      <div key={history.id} className="relative flex gap-4">
                        {/* Ícone do status */}
                        <div className={`relative z-10 flex items-center justify-center w-8 h-8 rounded-full ${
                          isFirst ? 'bg-primary' : 'bg-muted'
                        }`}>
                          <StatusIcon className={`w-4 h-4 ${
                            isFirst ? 'text-primary-foreground' : 'text-muted-foreground'
                          }`} />
                        </div>

                        {/* Conteúdo */}
                        <div className="flex-1 pb-6">
                          <div className="bg-muted/50 rounded-lg p-4">
                            <div className="flex items-start justify-between mb-2">
                              <h4 className={`font-semibold ${
                                isFirst ? 'text-primary' : 'text-foreground'
                              }`}>
                                {status.label}
                              </h4>
                              <span className="text-xs text-muted-foreground">
                                {new Date(history.createdAt).toLocaleString('pt-BR', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            {history.notes && (
                              <p className="text-sm text-muted-foreground">
                                {history.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
