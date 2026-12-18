import { AdminLayout } from "@/components/AdminLayout";
import { trpc } from "@/lib/trpc";
import { Users, Eye, Mail, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
  }).format(new Date(date));
}

export function AdminCustomers() {
  const { data: customers, isLoading } = trpc.admin.customers.list.useQuery();

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-[#8B7355] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Carregando clientes...</p>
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
          <h1 className="text-3xl font-bold text-gray-900">Clientes</h1>
          <p className="text-gray-600 mt-1">
            Visualize todos os clientes cadastrados
          </p>
        </div>

        {/* Customers Table */}
        {!customers || customers.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Nenhum cliente cadastrado
            </h3>
            <p className="text-gray-600">
              Os clientes aparecerão aqui quando se cadastrarem
            </p>
          </div>
        ) : (
          <>
            {/* Mobile: cards */}
            <div className="flex flex-col gap-3 md:hidden">
              {customers.map((customer) => (
                <div key={customer.id} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#8B7355] flex items-center justify-center text-white font-bold flex-shrink-0">
                      {customer.name?.[0]?.toUpperCase() || "?"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate">{customer.name || "Sem nome"}</p>
                      <p className="text-sm text-gray-500 truncate">{customer.email || "Sem email"}</p>
                    </div>
                    <Badge variant={customer.role === "admin" ? "default" : "secondary"} className="flex-shrink-0 text-xs">
                      {customer.role === "admin" ? "Admin" : "Cliente"}
                    </Badge>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
                    <span>Cadastro: {formatDate(customer.createdAt)}</span>
                    <span>Acesso: {customer.lastSignedIn ? formatDate(customer.lastSignedIn) : "Nunca"}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop: table */}
            <div className="hidden md:block bg-white rounded-lg border border-gray-200 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Método de Login</TableHead>
                    <TableHead>Cadastro</TableHead>
                    <TableHead>Último Acesso</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customers.map((customer) => (
                    <TableRow key={customer.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#8B7355] flex items-center justify-center text-white font-bold">
                            {customer.name?.[0]?.toUpperCase() || "?"}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{customer.name || "Sem nome"}</p>
                            <p className="text-sm text-gray-500">ID: {customer.id}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Mail className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-600">{customer.email || "Não informado"}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={customer.role === "admin" ? "default" : "secondary"}>
                          {customer.role === "admin" ? "Admin" : "Cliente"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-600">{formatDate(customer.createdAt)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-gray-600">
                          {customer.lastSignedIn ? formatDate(customer.lastSignedIn) : "Nunca"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-700 hover:bg-blue-50">
                          <Eye className="w-4 h-4 mr-1" />
                          Ver
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}

        {/* Summary */}
        {customers && customers.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-sm text-gray-600 mb-1">Total de Clientes</p>
              <p className="text-2xl font-bold text-gray-900">
                {customers.length}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-sm text-gray-600 mb-1">Cadastros Hoje</p>
              <p className="text-2xl font-bold text-green-600">
                {
                  customers.filter((c) => {
                    const today = new Date();
                    const createdAt = new Date(c.createdAt);
                    return (
                      createdAt.toDateString() === today.toDateString()
                    );
                  }).length
                }
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <p className="text-sm text-gray-600 mb-1">Cadastros Este Mês</p>
              <p className="text-2xl font-bold text-blue-600">
                {
                  customers.filter((c) => {
                    const now = new Date();
                    const createdAt = new Date(c.createdAt);
                    return (
                      createdAt.getMonth() === now.getMonth() &&
                      createdAt.getFullYear() === now.getFullYear()
                    );
                  }).length
                }
              </p>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
