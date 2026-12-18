export function PoliticaPrivacidade() {
  return (
    <div className="min-h-screen bg-[#FAF8F6]">
      <div className="container max-w-4xl py-12">
        <h1 className="text-4xl font-bold text-[#8B6F47] mb-8">Política de Privacidade</h1>
        
        <div className="bg-white rounded-lg p-8 shadow-sm space-y-6 text-gray-700">
          <section>
            <p className="mb-4">
              <strong>Última atualização:</strong> {new Date().toLocaleDateString('pt-BR')}
            </p>
            <p className="mb-4">
              A Mahalo Personalizado respeita sua privacidade e está comprometida em proteger seus dados pessoais. 
              Esta política explica como coletamos, usamos e protegemos suas informações.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">1. Informações que Coletamos</h2>
            <p className="mb-4">Coletamos as seguintes informações quando você utiliza nosso site:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Dados de cadastro:</strong> nome, email, telefone</li>
              <li><strong>Dados de entrega:</strong> endereço, CEP, cidade, estado</li>
              <li><strong>Dados de pagamento:</strong> informações processadas por gateway seguro (não armazenamos dados de cartão)</li>
              <li><strong>Dados de navegação:</strong> endereço IP, cookies, páginas visitadas</li>
              <li><strong>Dados de personalização:</strong> textos, nomes e preferências para produtos personalizados</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">2. Como Usamos Suas Informações</h2>
            <p className="mb-4">Utilizamos seus dados para:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Processar e entregar seus pedidos</li>
              <li>Enviar atualizações sobre status do pedido</li>
              <li>Personalizar produtos conforme sua solicitação</li>
              <li>Melhorar nossos produtos e serviços</li>
              <li>Enviar ofertas e promoções (com seu consentimento)</li>
              <li>Cumprir obrigações legais e fiscais</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">3. Compartilhamento de Dados</h2>
            <p className="mb-4">
              Não vendemos seus dados pessoais. Compartilhamos informações apenas com:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Transportadoras:</strong> para entrega dos produtos</li>
              <li><strong>Gateways de pagamento:</strong> para processar transações</li>
              <li><strong>Autoridades:</strong> quando exigido por lei</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">4. Segurança dos Dados</h2>
            <p className="mb-4">
              Utilizamos medidas de segurança técnicas e organizacionais para proteger seus dados contra acesso não autorizado, 
              perda ou alteração. Nosso site utiliza certificado SSL para criptografar informações sensíveis.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">5. Cookies</h2>
            <p className="mb-4">
              Utilizamos cookies para melhorar sua experiência de navegação, lembrar suas preferências e analisar o tráfego do site. 
              Você pode desativar cookies nas configurações do seu navegador, mas isso pode afetar algumas funcionalidades.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">6. Seus Direitos (LGPD)</h2>
            <p className="mb-4">Você tem direito a:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Acessar seus dados pessoais</li>
              <li>Corrigir dados incompletos ou desatualizados</li>
              <li>Solicitar exclusão de dados (exceto quando houver obrigação legal de retenção)</li>
              <li>Revogar consentimento para uso de dados</li>
              <li>Solicitar portabilidade dos dados</li>
            </ul>
            <p className="mt-4">
              Para exercer seus direitos, entre em contato através do email ou WhatsApp disponíveis no rodapé.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">7. Retenção de Dados</h2>
            <p className="mb-4">
              Mantemos seus dados pelo tempo necessário para cumprir as finalidades descritas nesta política 
              ou conforme exigido por lei (mínimo de 5 anos para dados fiscais).
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">8. Alterações nesta Política</h2>
            <p className="mb-4">
              Podemos atualizar esta política periodicamente. Alterações significativas serão comunicadas através do email cadastrado.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-[#A67C52] mb-4">9. Contato</h2>
            <p>
              Para dúvidas sobre esta política ou sobre o tratamento de seus dados, entre em contato através dos canais 
              disponíveis no rodapé do site.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
