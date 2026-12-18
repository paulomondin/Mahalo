export function PrazoProducao() {
  return (
    <div className="min-h-screen bg-[#FAF8F6]">
      <div className="container max-w-4xl py-12">
        <h1 className="text-4xl font-bold text-[#8B6F47] mb-8">Prazo de Produção e Entrega</h1>
        
        <div className="bg-white rounded-lg p-8 shadow-sm space-y-6 text-gray-700">
          <section>
            <p className="mb-4 text-lg">
              Entenda como funcionam os prazos para receber seu produto personalizado.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">Prazo Total = Produção + Frete</h2>
            <p className="mb-4">
              O prazo total para receber seu pedido é a <strong>soma de dois prazos</strong>:
            </p>
            <div className="bg-[#F5EDE4] p-6 rounded-lg mb-4">
              <p className="text-center text-xl font-semibold text-[#8B6F47]">
                Prazo de Produção + Prazo de Frete = Prazo Total
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">1. Prazo de Produção</h2>
            <p className="mb-4">
              Nossos produtos são feitos sob encomenda, especialmente para você. O prazo de produção varia conforme o tipo de produto:
            </p>
            
            <div className="space-y-4">
              <div className="border-l-4 border-[#D4B5A0] pl-4">
                <h3 className="font-semibold text-lg text-[#8B6F47]">Produtos Personalizados</h3>
                <p className="text-gray-600">5 a 7 dias úteis</p>
                <p className="text-sm text-gray-500 mt-1">
                  Garrafas, copos, canecas e outros itens com nome personalizado
                </p>
              </div>

              <div className="border-l-4 border-[#D4B5A0] pl-4">
                <h3 className="font-semibold text-lg text-[#8B6F47]">Produtos Prontos (Sem Personalização)</h3>
                <p className="text-gray-600">1 a 2 dias úteis</p>
                <p className="text-sm text-gray-500 mt-1">
                  Produtos sem personalização, disponíveis em estoque
                </p>
              </div>

              <div className="border-l-4 border-[#D4B5A0] pl-4">
                <h3 className="font-semibold text-lg text-[#8B6F47]">Pedidos Grandes (Acima de 10 unidades)</h3>
                <p className="text-gray-600">10 a 15 dias úteis</p>
                <p className="text-sm text-gray-500 mt-1">
                  Entre em contato para pedidos corporativos ou grandes quantidades
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">2. Prazo de Frete</h2>
            <p className="mb-4">
              Após a produção, o produto é enviado via Correios. O prazo de frete é calculado automaticamente no checkout 
              com base no seu CEP:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>PAC:</strong> 8 a 12 dias úteis (mais econômico)</li>
              <li><strong>SEDEX:</strong> 3 a 5 dias úteis (mais rápido)</li>
              <li><strong>Expresso:</strong> 1 a 2 dias úteis (grandes centros urbanos)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">Exemplo de Cálculo</h2>
            <div className="bg-[#F5EDE4] p-6 rounded-lg">
              <p className="mb-2"><strong>Produto:</strong> Garrafa Personalizada</p>
              <p className="mb-2"><strong>Prazo de Produção:</strong> 7 dias úteis</p>
              <p className="mb-2"><strong>Frete (SEDEX para SP):</strong> 5 dias úteis</p>
              <p className="mt-4 text-lg font-semibold text-[#8B6F47]">
                <strong>Prazo Total:</strong> 12 dias úteis (aproximadamente 2 semanas e meia em dias corridos)
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">Quando Começa a Contar?</h2>
            <p className="mb-4">
              O prazo de produção começa a contar <strong>após a confirmação do pagamento</strong>. 
              Você receberá um email confirmando o início da produção.
            </p>
            <p className="mb-4">
              <strong>Dias úteis:</strong> Segunda a sexta-feira, exceto feriados nacionais.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">Acompanhamento do Pedido</h2>
            <p className="mb-4">
              Você pode acompanhar o status do seu pedido através da sua conta:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Pedido Confirmado:</strong> Pagamento aprovado</li>
              <li><strong>Em Produção:</strong> Produto sendo personalizado</li>
              <li><strong>Enviado:</strong> Código de rastreio disponível</li>
              <li><strong>Entregue:</strong> Produto recebido</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">Datas Comemorativas</h2>
            <p className="mb-4">
              <strong>Atenção:</strong> Em datas comemorativas (Dia das Mães, Natal, etc.), 
              o prazo de produção pode ser estendido devido ao alto volume de pedidos. 
              Recomendamos fazer seu pedido com antecedência.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">Precisa com Urgência?</h2>
            <p className="mb-4">
              Entre em contato conosco pelo WhatsApp antes de fazer o pedido. 
              Podemos verificar a possibilidade de produção expressa (sujeito a taxa adicional).
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">Contato</h2>
            <p>
              Dúvidas sobre prazos? Entre em contato através do WhatsApp ou email disponíveis no rodapé do site.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
