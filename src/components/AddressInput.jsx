import { useState, useEffect, useRef, useCallback } from 'react';
import { MapPin, Search, Loader2, X, Star, Home, Briefcase } from 'lucide-react';

/**
 * AddressInput — Autocompletar de endereço inteligente
 * 
 * CONTROLLED COMPONENT: usa value/onChange do pai diretamente.
 * - Digita CEP (8 dígitos) → busca automática via ViaCEP
 * - Digita endereço → sugestões via Nominatim (OpenStreetMap)
 * - Clicou na sugestão → preenche o campo
 * - Endereços favoritos → exibe no topo do dropdown
 */
export default function AddressInput({ value = '', onChange, placeholder, label, icon, favoriteAddresses = [] }) {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [focused, setFocused] = useState(false);
  const debounceRef = useRef(null);
  const wrapperRef = useRef(null);

  // Fecha dropdown ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Busca CEP via ViaCEP
  const fetchCep = useCallback(async (cep) => {
    try {
      setLoading(true);
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await res.json();
      if (!data.erro) {
        const address = `${data.logradouro}, ${data.bairro} - ${data.localidade}/${data.uf}`;
        onChange?.(address);
        setSuggestions([]);
        setShowDropdown(false);
      }
    } catch (err) {
      console.warn('Erro ao buscar CEP:', err);
    } finally {
      setLoading(false);
    }
  }, [onChange]);

  // Busca sugestões via Nominatim
  const fetchSuggestions = useCallback(async (text) => {
    if (text.length < 3) { setSuggestions([]); return; }
    try {
      setLoading(true);
      const encoded = encodeURIComponent(text);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encoded}&countrycodes=br&limit=5&addressdetails=1`,
        { headers: { 'Accept-Language': 'pt-BR' } }
      );
      const data = await res.json();
      const results = data.map(item => ({
        display: item.display_name,
        short: formatAddress(item),
        lat: item.lat,
        lon: item.lon,
      }));
      setSuggestions(results);
      setShowDropdown(results.length > 0);
    } catch (err) {
      console.warn('Erro ao buscar endereços:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const formatAddress = (item) => {
    const parts = [];
    const a = item.address || {};
    if (a.road) parts.push(a.road);
    if (a.house_number) parts[parts.length - 1] += `, ${a.house_number}`;
    if (a.suburb || a.neighbourhood) parts.push(a.suburb || a.neighbourhood);
    if (a.city || a.town || a.village) parts.push(a.city || a.town || a.village);
    if (a.state) parts.push(a.state);
    return parts.join(' - ') || item.display_name;
  };

  // Handler — propaga diretamente para o pai via onChange
  const handleInputChange = (e) => {
    const text = e.target.value;
    onChange?.(text);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    const cleanCep = text.replace(/\D/g, '');
    if (cleanCep.length === 8 && /^\d{8}$/.test(cleanCep)) {
      fetchCep(cleanCep);
      return;
    }

    if (text.length >= 3) {
      debounceRef.current = setTimeout(() => fetchSuggestions(text), 400);
    } else {
      setSuggestions([]);
      setShowDropdown(false);
    }
  };

  const handleSelect = (suggestion) => {
    onChange?.(suggestion.short);
    setShowDropdown(false);
    setSuggestions([]);
  };

  return (
    <div ref={wrapperRef} className="relative w-full space-y-2">
      {label && (
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-2">
          {label}
        </label>
      )}
      <div className={`relative transition-all duration-300 ${focused ? 'scale-[1.01]' : 'scale-100'}`}>
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
          {loading ? <Loader2 size={18} className="animate-spin text-blue-500" /> : (icon || <MapPin size={18} />)}
        </div>
        <input
          type="text"
          value={value}
          onChange={handleInputChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder || "Rua, Bairro, Cidade..."}
          className="w-full bg-[#F8FAFC] border-2 border-[#F1F5F9] rounded-2xl p-4 pl-12 text-slate-800 font-bold text-sm outline-none transition-all focus:border-blue-500 focus:bg-white focus:shadow-xl focus:shadow-blue-500/10 placeholder:text-slate-300"
        />
        {value && (
          <button
            type="button"
            onClick={() => { onChange?.(''); setSuggestions([]); setShowDropdown(false); }}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-red-500 transition-colors"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* DROPDOWN DE SUGESTÕES */}
      {showDropdown && (favoriteAddresses.length > 0 || suggestions.length > 0) && (
        <div className="absolute z-50 w-full mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden"
          style={{ animation: 'fadeIn 0.2s ease-out' }}>
          
          {/* ENDEREÇOS FAVORITOS */}
          {favoriteAddresses.length > 0 && (
            <>
              <div className="px-4 py-2 bg-yellow-50 border-b border-yellow-100">
                <p className="text-[8px] font-black uppercase tracking-[0.2em] text-yellow-700 flex items-center gap-1">
                <Star size={10} fill="currentColor" /> Endereços Favoritos
              </p>
              </div>
              {favoriteAddresses.map((addr) => (
                <button
                  key={addr.id}
                  type="button"
                  onMouseDown={(e) => { e.preventDefault(); onChange?.(addr.address); }}
                  className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-yellow-50 transition-colors border-b border-slate-50 group"
                >
                  <div className="mt-1 flex-shrink-0 w-8 h-8 rounded-xl bg-yellow-100 flex items-center justify-center">
                    {addr.label.toLowerCase().includes('casa') ? (
                      <Home size={14} className="text-yellow-600" />
                    ) : addr.label.toLowerCase().includes('trabalho') ? (
                      <Briefcase size={14} className="text-yellow-600" />
                    ) : (
                      <Star size={14} className="text-yellow-600" fill="currentColor" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-800 truncate group-hover:text-yellow-700">{addr.label}</p>
                    <p className="text-[10px] text-slate-500 truncate">{addr.address}</p>
                  </div>
                </button>
              ))}
              {suggestions.length > 0 && (
                <div className="border-t border-slate-200"></div>
              )}
            </>
          )}

          {/* SUGESTÕES DE ENDEREÇO */}
          {suggestions.length > 0 && (
            <>
              {favoriteAddresses.length === 0 && (
                <div className="px-4 py-2 bg-slate-50 border-b border-slate-100">
                  <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-500">Sugestões</p>
                </div>
              )}
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  onMouseDown={(e) => { e.preventDefault(); handleSelect(s); }}
                  className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-blue-50 transition-colors border-b border-slate-50 last:border-none group"
                >
                  <div className="mt-1 flex-shrink-0">
                    <MapPin size={14} className="text-blue-500 group-hover:text-blue-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-700 truncate group-hover:text-blue-600">{s.short}</p>
                    <p className="text-[10px] text-slate-400 truncate">{s.display}</p>
                  </div>
                </button>
              ))}
              <div className="px-4 py-2 bg-slate-50 border-t border-slate-100">
                <p className="text-[8px] text-slate-400 font-bold text-center">Dados de © OpenStreetMap</p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
