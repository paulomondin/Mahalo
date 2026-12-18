# Integração PagBank - Resumo

## Endpoint Base
- **Sandbox:** `https://sandbox.api.pagseguro.com`
- **Produção:** `https://api.pagseguro.com`

## Autenticação
- Header: `Authorization: Bearer <token>`
- Token obtido no painel do PagBank

## Criar Pedido
**POST** `/orders`

```json
{
  "reference_id": "pedido-123",
  "customer": {
    "name": "Nome Cliente",
    "email": "email@example.com",
    "tax_id": "12345678909",
    "phones": [{
      "country": "55",
      "area": "11",
      "number": "999999999",
      "type": "MOBILE"
    }]
  },
  "items": [{
    "reference_id": "produto-1",
    "name": "Nome do Produto",
    "quantity": 1,
    "unit_amount": 5000  // em centavos
  }],
  "shipping": {
    "address": {
      "street": "Rua Exemplo",
      "number": "123",
      "complement": "Apto 1",
      "locality": "Bairro",
      "city": "São Paulo",
      "region_code": "SP",
      "country": "BRA",
      "postal_code": "01234567"
    }
  },
  "notification_urls": [
    "https://seusite.com/webhook/pagbank"
  ],
  "charges": [{
    "reference_id": "cobranca-1",
    "description": "Descrição da cobrança",
    "amount": {
      "value": 5000,  // em centavos
      "currency": "BRL"
    },
    "payment_method": {
      "type": "CREDIT_CARD",  // ou "PIX", "BOLETO"
      "installments": 1,
      "capture": true,
      "card": {
        "number": "4111111111111111",
        "exp_month": "12",
        "exp_year": "2030",
        "security_code": "123",
        "holder": {
          "name": "Nome no Cartão"
        }
      }
    }
  }]
}
```

## Status de Pagamento
- `AUTHORIZED` - Autorizado
- `PAID` - Pago
- `IN_ANALYSIS` - Em análise
- `DECLINED` - Recusado
- `CANCELED` - Cancelado
- `WAITING` - Aguardando pagamento (boleto/PIX)

## Webhooks
PagBank envia notificações POST para URLs configuradas em `notification_urls`.

Payload do webhook tem mesma estrutura da resposta da API.

Headers importantes:
- `x-product-origin`: "ORDER"
- `x-product-id`: ID do pedido

## Métodos de Pagamento
1. **Cartão de Crédito** - `type: "CREDIT_CARD"`
2. **PIX** - `type: "PIX"` (gera QR Code)
3. **Boleto** - `type: "BOLETO"` (gera boleto)

## Observações
- Valores sempre em **centavos** (R$ 50,00 = 5000)
- CPF/CNPJ sem formatação (apenas números)
- CEP sem hífen
