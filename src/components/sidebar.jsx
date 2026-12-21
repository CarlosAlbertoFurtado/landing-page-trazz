import { Link } from "react-router-dom";
import { Package, Truck, User } from "lucide-react";

export default function Sidebar() {
  return (

    <aside className="w-64 bg-white border-r min-h-screen p-6">

      <h2 className="font-bold text-lg mb-6">
        Painel
      </h2>

      <nav className="flex flex-col gap-4">

        <Link to="/dashboard" className="flex items-center gap-3 text-gray-700 hover:text-black">
          <Package size={20}/>
          Meus fretes
        </Link>

        <Link to="/fretes" className="flex items-center gap-3 text-gray-700 hover:text-black">
          <Truck size={20}/>
          Buscar fretes
        </Link>

        <Link to="/perfil" className="flex items-center gap-3 text-gray-700 hover:text-black">
          <User size={20}/>
          Perfil
        </Link>

      </nav>

    </aside>

  );
}