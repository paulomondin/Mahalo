export function PoliticaTroca() {
  return (
    <div className="min-h-screen bg-[#FAF8F6]">
      <div className="container max-w-4xl py-12">
        <h1 className="text-4xl font-bold text-[#8B6F47] mb-8">Política de Troca e Devolução</h1>
        
        <div className="bg-white rounded-lg p-8 shadow-sm space-y-6 text-gray-700">
          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">Prazo para Troca e Devolução</h2>
            <p className="mb-4">
              Você tem até <strong>7 dias corridos</strong> após o recebimento do produto para solicitar troca ou devolução, 
              conforme o Código de Defesa do Consumidor (Art. 49).
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">Produtos Personalizados</h2>
            <p className="mb-4">
              <strong>Importante:</strong> Produtos personalizados (com nome, foto ou personalização específica) 
              <strong> NÃO podem ser trocados ou devolvidos</strong>, exceto em casos de:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Defeito de fabricação</li>
              <li>Erro na personalização (diferente do solicitado)</li>
              <li>Produto danificado no transporte</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">Produtos Não Personalizados</h2>
            <p className="mb-4">
              Para produtos sem personalização, aceitamos trocas e devoluções desde que:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>O produto esteja em sua embalagem original</li>
              <li>Não tenha sido usado ou danificado</li>
              <li>Acompanhado de nota fiscal</li>
              <li>Solicitação feita dentro do prazo de 7 dias</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">Como Solicitar</h2>
            <p className="mb-4">
              Para solicitar troca ou devolução, entre em contato através do WhatsApp ou email informando:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Número do pedido</li>
              <li>Motivo da troca/devolução</li>
              <li>Fotos do produto (se aplicável)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">Reembolso</h2>
            <p className="mb-4">
              Após aprovação da devolução, o reembolso será processado em até <strong>10 dias úteis</strong> 
              na mesma forma de pagamento utilizada na compra.
            </p>
            <p>
              <strong>Frete de devolução:</strong> Em caso de defeito ou erro nosso, o frete de devolução é por nossa conta. 
              Em outros casos, o frete fica por conta do cliente.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">Contato</h2>
            <p>
              Dúvidas? Entre em contato conosco através do WhatsApp ou email disponíveis no rodapé do site.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
