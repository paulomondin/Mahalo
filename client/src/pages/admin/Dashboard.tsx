import { AdminLayout } from "@/components/AdminLayout";
import { trpc } from "@/lib/trpc";
import {
  Package,
  ShoppingCart,
  Users,
  TrendingUp,
  DollarSign,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

export function AdminDashboard() {
  const { data: stats, isLoading } = trpc.admin.stats.useQuery();

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-[#8B7355] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Carregando estatísticas...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (!stats) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <p className="text-gray-600">Erro ao carregar estatísticas</p>
        </div>
      </AdminLayout>
    );
  }

  const statCards = [
    {
      title: "Total de Produtos",
      value: stats.totalProducts,
      icon: Package,
      color: "text-blue-600",
      bgColor: "bg-blue-100",
    },
    {
      title: "Total de Pedidos",
      value: stats.totalOrders,
      icon: ShoppingCart,
      color: "text-green-600",
      bgColor: "bg-green-100",
    },
    {
      title: "Total de Clientes",
      value: stats.totalUsers,
      icon: Users,
      color: "text-purple-600",
      bgColor: "bg-purple-100",
    },
  ];

  const revenueCards = [
    {
      title: "Faturamento Hoje",
      value: formatCurrency(stats.todayRevenue),
      subtitle: `${stats.todayOrders} pedidos`,
      icon: DollarSign,
      color: "text-emerald-600",
      bgColor: "bg-emerald-100",
    },
    {
      title: "Faturamento Semana",
      value: formatCurrency(stats.weekRevenue),
      subtitle: `${stats.weekOrders} pedidos`,
      icon: TrendingUp,
      color: "text-amber-600",
      bgColor: "bg-amber-100",
    },
    {
      title: "Faturamento Mês",
      value: formatCurrency(stats.monthRevenue),
      subtitle: `${stats.monthOrders} pedidos`,
      icon: TrendingUp,
      color: "text-rose-600",
      bgColor: "bg-rose-100",
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">
            Visão geral do seu e-commerce Mahalo Personalizado
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {statCards.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.title}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">
                    {stat.title}
                  </CardTitle>
                  <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                    <Icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900">
                    {stat.value}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Revenue Cards */}
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Faturamento</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {revenueCards.map((stat) => {
              const Icon = stat.icon;
              return (
                <Card key={stat.title}>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-gray-600">
                      {stat.title}
                    </CardTitle>
                    <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                      <Icon className={`w-5 h-5 ${stat.color}`} />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-gray-900">
                      {stat.value}
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{stat.subtitle}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Ações Rápidas</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <a
              href="/admin/products"
              className="p-6 bg-white rounded-lg border border-gray-200 hover:border-[#8B7355] hover:shadow-md transition-all"
            >
              <Package className="w-8 h-8 text-[#8B7355] mb-3" />
              <h3 className="font-semibold text-gray-900 mb-1">
                Gerenciar Produtos
              </h3>
              <p className="text-sm text-gray-600">
                Adicionar, editar ou remover produtos
              </p>
            </a>

            <a
              href="/admin/orders"
              className="p-6 bg-white rounded-lg border border-gray-200 hover:border-[#8B7355] hover:shadow-md transition-all"
            >
              <ShoppingCart className="w-8 h-8 text-[#8B7355] mb-3" />
              <h3 className="font-semibold text-gray-900 mb-1">
                Ver Pedidos
              </h3>
              <p className="text-sm text-gray-600">
                Acompanhar e gerenciar pedidos
              </p>
            </a>

            <a
              href="/admin/customers"
              className="p-6 bg-white rounded-lg border border-gray-200 hover:border-[#8B7355] hover:shadow-md transition-all"
            >
              <Users className="w-8 h-8 text-[#8B7355] mb-3" />
              <h3 className="font-semibold text-gray-900 mb-1">
                Ver Clientes
              </h3>
              <p className="text-sm text-gray-600">
                Visualizar base de clientes
              </p>
            </a>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="p-6 bg-white rounded-lg border border-gray-200 hover:border-[#8B7355] hover:shadow-md transition-all"
            >
              <TrendingUp className="w-8 h-8 text-[#8B7355] mb-3" />
              <h3 className="font-semibold text-gray-900 mb-1">
                Ver Loja
              </h3>
              <p className="text-sm text-gray-600">
                Visualizar site como cliente
              </p>
            </a>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
