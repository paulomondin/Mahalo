export function TermosUso() {
  return (
    <div className="min-h-screen bg-[#FAF8F6]">
      <div className="container max-w-4xl py-12">
        <h1 className="text-4xl font-bold text-[#8B6F47] mb-8">Termos de Uso</h1>
        
        <div className="bg-white rounded-lg p-8 shadow-sm space-y-6 text-gray-700">
          <section>
            <p className="mb-4">
              <strong>Última atualização:</strong> {new Date().toLocaleDateString('pt-BR')}
            </p>
            <p className="mb-4">
              Bem-vindo à Mahalo Personalizado. Ao acessar e usar este site, você concorda com os seguintes termos e condições. 
              Leia atentamente antes de realizar qualquer compra.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">1. Aceitação dos Termos</h2>
            <p className="mb-4">
              Ao utilizar nosso site e realizar compras, você declara ter lido, compreendido e concordado com estes Termos de Uso 
              e com nossa Política de Privacidade.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">2. Cadastro e Conta</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Você deve fornecer informações verdadeiras e atualizadas no cadastro</li>
              <li>É sua responsabilidade manter a confidencialidade de sua senha</li>
              <li>Você é responsável por todas as atividades realizadas em sua conta</li>
              <li>Notifique-nos imediatamente sobre qualquer uso não autorizado</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">3. Produtos e Preços</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Todos os preços estão em Reais (BRL) e incluem impostos</li>
              <li>Reservamo-nos o direito de alterar preços sem aviso prévio</li>
              <li>Imagens são ilustrativas e podem variar ligeiramente do produto real</li>
              <li>Produtos personalizados seguem especificações fornecidas pelo cliente</li>
              <li>Erros tipográficos ou de sistema não nos obrigam a honrar preços incorretos</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">4. Pedidos e Pagamento</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Pedidos estão sujeitos à disponibilidade de estoque</li>
              <li>Reservamo-nos o direito de recusar ou cancelar pedidos</li>
              <li>Pagamento deve ser confirmado antes do início da produção</li>
              <li>Aceitamos as formas de pagamento exibidas no checkout</li>
              <li>Nota fiscal será emitida para todos os pedidos</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">5. Produtos Personalizados</h2>
            <p className="mb-4">
              Para produtos personalizados:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Verifique cuidadosamente os dados antes de finalizar o pedido</li>
              <li>Não nos responsabilizamos por erros de digitação do cliente</li>
              <li>Prazo de produção é adicional ao prazo de entrega</li>
              <li>Produtos personalizados não podem ser trocados (exceto defeito)</li>
              <li>Aprovação prévia pode ser solicitada antes da produção</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">6. Entrega</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Prazos de entrega são estimados e começam após confirmação do pagamento</li>
              <li>Prazo de produção é adicional ao prazo de frete</li>
              <li>Não nos responsabilizamos por atrasos da transportadora</li>
              <li>Endereço de entrega deve ser fornecido corretamente</li>
              <li>Tentativas de entrega seguem política da transportadora</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">7. Direito de Arrependimento</h2>
            <p className="mb-4">
              Conforme Código de Defesa do Consumidor (Art. 49), você tem 7 dias corridos para desistir da compra, 
              exceto para produtos personalizados. Consulte nossa Política de Troca e Devolução para mais detalhes.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">8. Propriedade Intelectual</h2>
            <p className="mb-4">
              Todo conteúdo deste site (textos, imagens, logos, designs) é protegido por direitos autorais e propriedade intelectual. 
              É proibida a reprodução sem autorização prévia.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">9. Uso Adequado</h2>
            <p className="mb-4">Você concorda em NÃO:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Usar o site para fins ilegais ou não autorizados</li>
              <li>Tentar acessar áreas restritas do sistema</li>
              <li>Interferir no funcionamento do site</li>
              <li>Enviar conteúdo ofensivo, difamatório ou ilegal</li>
              <li>Fazer uso comercial não autorizado do site</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">10. Limitação de Responsabilidade</h2>
            <p className="mb-4">
              Não nos responsabilizamos por:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Danos indiretos ou consequenciais</li>
              <li>Perda de dados ou lucros</li>
              <li>Interrupções temporárias do serviço</li>
              <li>Erros de digitação do cliente em personalizações</li>
              <li>Atrasos causados por transportadoras ou força maior</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">11. Alterações nos Termos</h2>
            <p className="mb-4">
              Reservamo-nos o direito de modificar estes termos a qualquer momento. 
              Alterações entram em vigor imediatamente após publicação no site.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">12. Lei Aplicável</h2>
            <p className="mb-4">
              Estes termos são regidos pelas leis brasileiras. 
              Foro da comarca do vendedor para resolução de disputas.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">13. Contato</h2>
            <p>
              Para dúvidas sobre estes termos, entre em contato através dos canais disponíveis no rodapé do site.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
