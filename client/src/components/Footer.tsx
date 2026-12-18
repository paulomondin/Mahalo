import { Link } from "wouter";

export default function Footer() {
  return (
    <footer className="bg-muted border-t border-border py-8 md:py-12">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* Sobre */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">
              Mahalo Personalizado
            </h3>
            <p className="text-sm text-muted-foreground">
              Transformando momentos em memórias inesquecíveis com presentes
              personalizados únicos.
            </p>
          </div>

          {/* Links Rápidos */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">
              Links Rápidos
            </h3>
            <nav className="space-y-2">
              <Link href="/quem-somos" className="block text-sm text-muted-foreground hover:text-primary transition-colors">
                Quem Somos
              </Link>
              <Link href="/prazo-producao" className="block text-sm text-muted-foreground hover:text-primary transition-colors">
                Prazo de Produção
              </Link>
              <Link href="/politica-troca" className="block text-sm text-muted-foreground hover:text-primary transition-colors">
                Política de Troca
              </Link>
            </nav>
          </div>

          {/* Políticas */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">
              Políticas
            </h3>
            <nav className="space-y-2">
              <Link href="/politica-privacidade" className="block text-sm text-muted-foreground hover:text-primary transition-colors">
                Política de Privacidade
              </Link>
              <Link href="/termos-uso" className="block text-sm text-muted-foreground hover:text-primary transition-colors">
                Termos de Uso
              </Link>
            </nav>
          </div>

          {/* Contato */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">Contato</h3>
            <p className="text-sm text-muted-foreground mb-2">
              WhatsApp: (16) 99202-0932
            </p>
            <p className="text-sm text-muted-foreground">
              Sertãozinho - SP
            </p>
          </div>
        </div>

        {/* Copyright */}
        <div className="border-t border-border pt-6 text-center">
          <p className="text-sm text-muted-foreground mb-2">
            © 2026 Mahalo Personalizado. Todos os direitos reservados.
          </p>
          <p className="text-xs text-muted-foreground">
            Desenvolvido por{" "}
            <a
              href="https://www.agilizasite.com.br"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              Agiliza Site
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
