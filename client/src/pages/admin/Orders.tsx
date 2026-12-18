import { AdminLayout } from "@/components/AdminLayout";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { ShoppingCart, Eye, Package, Truck, CheckCircle, XCircle, Edit } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(date));
}

const statusConfig = {
  pending: {
    label: "Pendente",
    color: "bg-yellow-100 text-yellow-800",
    icon: Package,
  },
  paid: {
    label: "Pago",
    color: "bg-green-100 text-green-800",
    icon: CheckCircle,
  },
  processing: {
    label: "Em Produção",
    color: "bg-blue-100 text-blue-800",
    icon: Package,
  },
  shipped: {
    label: "Enviado",
    color: "bg-purple-100 text-purple-800",
    icon: Truck,
  },
  delivered: {
    label: "Entregue",
    color: "bg-emerald-100 text-emerald-800",
    icon: CheckCircle,
  },
  cancelled: {
    label: "Cancelado",
    color: "bg-red-100 text-red-800",
    icon: XCircle,
  },
};

export function AdminOrders() {
  const { data: orders, isLoading } = trpc.admin.orders.list.useQuery();
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [statusNotes, setStatusNotes] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  
  const utils = trpc.useUtils();
  const updateStatusMutation = trpc.admin.orders.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Status atualizado com sucesso!");
      utils.admin.orders.list.invalidate();
      setShowStatusModal(false);
      setSelectedOrder(null);
      setNewStatus("");
      setStatusNotes("");
    },
    onError: (error) => {
      toast.error("Erro ao atualizar status: " + error.message);
    },
  });
  
  const updateTrackingMutation = trpc.admin.orders.updateTracking.useMutation({
    onSuccess: () => {
      toast.success("Código de rastreio atualizado!");
      utils.admin.orders.list.invalidate();
      setShowStatusModal(false);
      setSelectedOrder(null);
      setTrackingCode("");
    },
    onError: (error) => {
      toast.error("Erro ao atualizar rastreio: " + error.message);
    },
  });
  
  const handleOpenStatusModal = (order: any) => {
    setSelectedOrder(order);
    setNewStatus(order.status);
    setTrackingCode(order.trackingCode || "");
    setShowStatusModal(true);
  };
  
  const handleUpdateStatus = () => {
    if (!selectedOrder || !newStatus) return;
    updateStatusMutation.mutate({
      orderId: selectedOrder.id,
      status: newStatus as any,
      notes: statusNotes || undefined,
    });
  };
  
  const handleUpdateTracking = () => {
    if (!selectedOrder || !trackingCode.trim()) {
      toast.error("Código de rastreio é obrigatório");
      return;
    }
    updateTrackingMutation.mutate({
      orderId: selectedOrder.id,
      trackingCode: trackingCode.trim(),
    });
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-[#8B7355] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Carregando pedidos...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Pedidos</h1>
          <p className="text-gray-600 mt-1">
            Gerencie todos os pedidos da sua loja
          </p>
        </div>

        {/* Orders Table */}
        {!orders || orders.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <ShoppingCart className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Nenhum pedido ainda
            </h3>
            <p className="text-gray-600">
              Os pedidos aparecerão aqui quando os clientes fizerem compras
            </p>
          </div>
        ) : (
          <>
            {/* Mobile: cards */}
            <div className="flex flex-col gap-3 md:hidden">
              {orders.map((order) => {
                const status = statusConfig[order.status] || statusConfig.pending;
                const StatusIcon = status.icon;
                return (
                  <div key={order.id} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-gray-900">#{order.orderNumber}</p>
                        <p className="text-sm text-gray-600">{order.shippingName}</p>
                        <p className="text-xs text-gray-400">{order.shippingEmail}</p>
                      </div>
                      <Badge className={status.color + " flex-shrink-0"}>
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {status.label}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">{formatDate(order.createdAt)}</span>
                      <span className="font-bold text-[#8B7355]">{formatCurrency(order.total)}</span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-blue-600 border-blue-200 hover:bg-blue-50"
                      onClick={() => handleOpenStatusModal(order)}
                    >
                      <Edit className="w-4 h-4 mr-1" />
                      Editar Pedido
                    </Button>
                  </div>
                );
              })}
            </div>

            {/* Desktop: table */}
            <div className="hidden md:block bg-white rounded-lg border border-gray-200 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pedido</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Pagamento</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => {
                    const status = statusConfig[order.status] || statusConfig.pending;
                    const StatusIcon = status.icon;
                    return (
                      <TableRow key={order.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium text-gray-900">#{order.orderNumber}</p>
                            <p className="text-sm text-gray-500">ID: {order.id}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-gray-900">{order.shippingName}</p>
                            <p className="text-sm text-gray-500">{order.shippingEmail}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-gray-600">{formatDate(order.createdAt)}</span>
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-gray-900">{formatCurrency(order.total)}</p>
                        </TableCell>
                        <TableCell>
                          <Badge className={status.color}>
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {status.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="text-sm text-gray-600">{order.paymentMethod || "N/A"}</p>
                            {order.paymentStatus && (
                              <p className="text-xs text-gray-500">{order.paymentStatus}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                            onClick={() => handleOpenStatusModal(order)}
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Editar
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </>
        )}

        {/* Summary */}
        {orders && orders.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-sm text-gray-600 mb-1">Total</p>
              <p className="text-2xl font-bold text-gray-900">
                {orders.length}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-sm text-gray-600 mb-1">Pendentes</p>
              <p className="text-2xl font-bold text-yellow-600">
                {orders.filter((o) => o.status === "pending").length}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-sm text-gray-600 mb-1">Pagos</p>
              <p className="text-2xl font-bold text-green-600">
                {orders.filter((o) => o.status === "paid").length}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-sm text-gray-600 mb-1">Enviados</p>
              <p className="text-2xl font-bold text-purple-600">
                {orders.filter((o) => o.status === "shipped").length}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-sm text-gray-600 mb-1">Entregues</p>
              <p className="text-2xl font-bold text-emerald-600">
                {orders.filter((o) => o.status === "delivered").length}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Modal de Edição de Status */}
      <Dialog open={showStatusModal} onOpenChange={setShowStatusModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Atualizar Pedido #{selectedOrder?.orderNumber}</DialogTitle>
            <DialogDescription>
              Atualize o status e código de rastreio do pedido
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Status */}
            <div className="space-y-2">
              <Label htmlFor="status">Status do Pedido</Label>
              <Select value={newStatus} onValueChange={setNewStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pendente</SelectItem>
                  <SelectItem value="paid">Pago</SelectItem>
                  <SelectItem value="processing">Em Produção</SelectItem>
                  <SelectItem value="shipped">Enviado</SelectItem>
                  <SelectItem value="delivered">Entregue</SelectItem>
                  <SelectItem value="cancelled">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Observações */}
            <div className="space-y-2">
              <Label htmlFor="notes">Observações (opcional)</Label>
              <Textarea
                id="notes"
                placeholder="Adicione observações sobre a mudança de status..."
                value={statusNotes}
                onChange={(e) => setStatusNotes(e.target.value)}
                rows={3}
              />
            </div>

            {/* Código de Rastreio */}
            <div className="space-y-2">
              <Label htmlFor="tracking">Código de Rastreio</Label>
              <Input
                id="tracking"
                placeholder="Ex: BR123456789BR"
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
              />
              {selectedOrder?.trackingCode && (
                <p className="text-xs text-gray-500">
                  Atual: {selectedOrder.trackingCode}
                </p>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowStatusModal(false)}
            >
              Cancelar
            </Button>
            {trackingCode.trim() && trackingCode !== selectedOrder?.trackingCode && (
              <Button
                type="button"
                variant="outline"
                onClick={handleUpdateTracking}
                disabled={updateTrackingMutation.isPending}
              >
                {updateTrackingMutation.isPending ? "Salvando..." : "Salvar Rastreio"}
              </Button>
            )}
            <Button
              type="button"
              onClick={handleUpdateStatus}
              disabled={updateStatusMutation.isPending || newStatus === selectedOrder?.status}
            >
              {updateStatusMutation.isPending ? "Atualizando..." : "Atualizar Status"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
