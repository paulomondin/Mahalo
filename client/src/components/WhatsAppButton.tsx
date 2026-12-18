export default function WhatsAppButton() {
  const phoneNumber = "5516992020932";
  const message = encodeURIComponent(
    "Olá! Vim do site e gostaria de mais informações sobre os produtos personalizados."
  );
  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${message}`;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Fale conosco pelo WhatsApp"
      className="fixed bottom-6 right-6 z-50 animate-bounce"
      onClick={(e) => e.stopPropagation()}
    >
      <span className="flex items-center justify-center w-16 h-16 rounded-full bg-green-500 hover:bg-green-600 shadow-lg transition-colors cursor-pointer">
        {/* WhatsApp SVG oficial */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 32 32"
          className="w-9 h-9 fill-white"
        >
          <path d="M16.003 2.667C8.639 2.667 2.667 8.638 2.667 16c0 2.354.627 4.663 1.817 6.682L2.667 29.333l6.826-1.79A13.27 13.27 0 0 0 16.003 29.333C23.364 29.333 29.333 23.362 29.333 16S23.364 2.667 16.003 2.667zm0 2.4c5.922 0 10.93 5.008 10.93 10.933S21.925 26.933 16.003 26.933a10.9 10.9 0 0 1-5.578-1.531l-.399-.238-4.052 1.063 1.08-3.944-.262-.412A10.894 10.894 0 0 1 5.07 16c0-5.925 5.007-10.933 10.933-10.933zm-3.09 5.6c-.22 0-.578.082-.882.41-.303.328-1.158 1.132-1.158 2.76 0 1.63 1.185 3.205 1.35 3.428.165.222 2.318 3.74 5.705 5.097 2.83 1.118 3.387.895 3.997.84.61-.056 1.97-.806 2.248-1.584.278-.778.278-1.444.194-1.584-.083-.14-.304-.222-.636-.388-.332-.167-1.97-.972-2.275-1.083-.304-.11-.525-.167-.747.167-.22.333-.857 1.083-1.05 1.305-.193.222-.386.25-.718.083-.332-.167-1.4-.516-2.667-1.645-.985-.878-1.65-1.962-1.843-2.295-.193-.333-.02-.513.145-.68.149-.148.332-.388.498-.582.166-.194.22-.333.332-.555.11-.222.055-.416-.028-.582-.083-.167-.74-1.8-1.02-2.46-.27-.648-.547-.56-.747-.57a13.9 13.9 0 0 0-.632-.017z" />
        </svg>
      </span>
    </a>
  );
}
