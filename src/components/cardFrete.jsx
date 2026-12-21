export default function CardFrete({origem,destino,descricao}){

    return(
  
      <div className="bg-white p-6 rounded-lg shadow">
  
        <h3 className="text-lg font-semibold">
          {origem} → {destino}
        </h3>
  
        <p className="text-gray-600 mt-2">
          {descricao}
        </p>
  
        <button className="mt-4 bg-black text-white px-4 py-2 rounded">
          Tenho interesse
        </button>
  
      </div>
  
    )
  
  }