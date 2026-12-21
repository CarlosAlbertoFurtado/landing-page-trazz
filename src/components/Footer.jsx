export default function Footer() {
  return (
    <footer className="bg-white py-12 px-6 border-t border-gray-200 mt-20">
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="text-center md:text-left">
          <h2 className="text-[#1877f2] text-3xl font-black italic tracking-tighter">TRAZZ</h2>
          <p className="text-gray-400 font-bold">© 2026 - Conectando Fretes</p>
        </div>
        <div className="max-w-md bg-gray-50 p-4 rounded-xl border border-gray-200">
          <p className="text-[11px] text-gray-500 leading-tight font-semibold uppercase italic">
            ISENÇÃO DE RESPONSABILIDADE: O TRAZZ é apenas um facilitador de contatos. 
            Não realizamos fretes, não cobramos taxas e não nos responsabilizamos pela conduta de motoristas ou clientes. 
            A negociação é de inteira responsabilidade dos usuários.
          </p>
        </div>
      </div>
    </footer>
  );
}