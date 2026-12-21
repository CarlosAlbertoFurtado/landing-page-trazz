import { useState, useEffect } from 'react';
import { AdminService } from '../services/api';
import { useToast } from '../components/Toast';
import { Loader2, DollarSign, CheckCircle2, XCircle, Clock, Search, Filter, ShieldCheck, Download, AlertTriangle, ArrowUpRight, TrendingUp, X } from 'lucide-react';

export default function AdminWithdrawals() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [withdrawals, setWithdrawals] = useState([]);
  const [summary, setSummary] = useState(null);
  const [statusFilter, setStatusFilter] = useState('pending'); // pending, completed, failed, all
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionLoading, setActionLoading] = useState(null);
  
  // Modal state
  const [selectedWithdrawal, setSelectedWithdrawal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [modalType, setModalType] = useState(null); // 'approve' | 'reject' | null

  const loadData = async () => {
    try {
      setLoading(true);
      const [withdrawalsRes, summaryRes] = await Promise.all([
        AdminService.getWithdrawals(statusFilter, page),
        AdminService.getFinancialSummary()
      ]);
      
      setWithdrawals(withdrawalsRes.data);
      setTotalPages(withdrawalsRes.pagination.totalPages);
      setSummary(summaryRes);
    } catch (err) {
      toast.error('Erro ao carregar dados financeiros');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, page]);

  const handleApprove = async () => {
    if (!selectedWithdrawal) return;
    
    try {
      setActionLoading(selectedWithdrawal.id);
      await AdminService.approveWithdrawal(selectedWithdrawal.id);
      toast.success('Saque aprovado! O motorista foi notificado.');
      setModalType(null);
      setSelectedWithdrawal(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao aprovar saque');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    if (!selectedWithdrawal) return;
    if (rejectReason.trim().length < 3) {
      toast.error('Informe um motivo válido para a rejeição');
      return;
    }
    
    try {
      setActionLoading(selectedWithdrawal.id);
      await AdminService.rejectWithdrawal(selectedWithdrawal.id, rejectReason);
      toast.success('Saque rejeitado e saldo devolvido ao motorista.');
      setModalType(null);
      setSelectedWithdrawal(null);
      setRejectReason('');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao rejeitar saque');
    } finally {
      setActionLoading(null);
    }
  };

  const openModal = (withdrawal, type) => {
    setSelectedWithdrawal(withdrawal);
    setModalType(type);
    setRejectReason('');
  };

  const formatCurrency = (cents) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
  };

  const formatDate = (dateString) => {
    return new Intl.DateTimeFormat('pt-BR', { 
      day: '2-digit', month: '2-digit', year: '2-digit', 
      hour: '2-digit', minute: '2-digit' 
    }).format(new Date(dateString));
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed': return <span className="bg-green-100 text-green-700 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1 w-max"><CheckCircle2 size={12} /> Pago</span>;
      case 'pending': return <span className="bg-amber-100 text-amber-700 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1 w-max"><Clock size={12} /> Pendente</span>;
      case 'failed': return <span className="bg-red-100 text-red-700 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1 w-max"><XCircle size={12} /> Recusado</span>;
      default: return <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1 w-max">{status}</span>;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 page-fade">
      {/* Header Admin */}
      <div className="bg-[#0F172A] text-white pt-10 pb-20 px-4 rounded-b-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500 rounded-full blur-[100px] opacity-20 -translate-y-1/2 translate-x-1/2"></div>
        <div className="max-w-4xl mx-auto relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
              <ShieldCheck size={20} className="text-white" />
            </div>
            <div>
              <p className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em]">Painel Administrativo</p>
              <h1 className="text-2xl font-black italic tracking-tighter uppercase">Saques PIX</h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 -mt-12 relative z-20 space-y-6">
        
        {/* Cards de Resumo */}
        {summary && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Pendentes</p>
                <Clock size={14} className="text-amber-500" />
              </div>
              <p className="text-xl font-black text-slate-800">{formatCurrency(summary.pending.totalCents)}</p>
              <p className="text-[10px] font-bold text-amber-600 mt-1">{summary.pending.count} solicitações</p>
            </div>
            
            <div className="bg-white p-4 rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Pagos Hoje</p>
                <TrendingUp size={14} className="text-green-500" />
              </div>
              <p className="text-xl font-black text-slate-800">{formatCurrency(summary.paidToday.totalCents)}</p>
              <p className="text-[10px] font-bold text-green-600 mt-1">{summary.paidToday.count} saques</p>
            </div>

            <div className="bg-white p-4 rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total Pago</p>
                <CheckCircle2 size={14} className="text-blue-500" />
              </div>
              <p className="text-xl font-black text-slate-800">{formatCurrency(summary.totalPaid.totalCents)}</p>
              <p className="text-[10px] font-bold text-blue-600 mt-1">{summary.totalPaid.count} saques</p>
            </div>

            <div className="bg-gradient-to-br from-blue-900 to-[#0F172A] p-4 rounded-2xl shadow-xl shadow-blue-900/20 border border-blue-800 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-blue-500 rounded-full blur-[20px] opacity-20"></div>
              <div className="flex items-center justify-between mb-2 relative z-10">
                <p className="text-[9px] font-black text-blue-300 uppercase tracking-widest">Receita Trazz</p>
                <DollarSign size={14} className="text-green-400" />
              </div>
              <p className="text-xl font-black text-white relative z-10">{formatCurrency(summary.platformRevenue.totalCents)}</p>
              <p className="text-[10px] font-bold text-blue-400 mt-1 relative z-10">Taxas e comissões</p>
            </div>
          </div>
        )}

        {/* Filtros */}
        <div className="bg-white p-2 flex items-center justify-between gap-2 rounded-2xl shadow-md border border-slate-100 overflow-x-auto">
          <div className="flex items-center gap-2">
            <button 
              onClick={() => { setStatusFilter('pending'); setPage(1); }}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 whitespace-nowrap ${statusFilter === 'pending' ? 'bg-amber-100 text-amber-700' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <Clock size={12} /> Pendentes
            </button>
            <button 
              onClick={() => { setStatusFilter('completed'); setPage(1); }}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 whitespace-nowrap ${statusFilter === 'completed' ? 'bg-green-100 text-green-700' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <CheckCircle2 size={12} /> Pagos
            </button>
            <button 
              onClick={() => { setStatusFilter('failed'); setPage(1); }}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 whitespace-nowrap ${statusFilter === 'failed' ? 'bg-red-100 text-red-700' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <XCircle size={12} /> Recusados
            </button>
            <button 
              onClick={() => { setStatusFilter('all'); setPage(1); }}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 whitespace-nowrap ${statusFilter === 'all' ? 'bg-blue-100 text-blue-700' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <Filter size={12} /> Todos
            </button>
          </div>
        </div>

        {/* Lista de Saques */}
        <div className="bg-white rounded-[2rem] shadow-xl border border-slate-100 overflow-hidden">
          {loading ? (
            <div className="p-12 flex flex-col items-center justify-center">
              <Loader2 size={32} className="animate-spin text-blue-600 mb-4" />
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Carregando dados...</p>
            </div>
          ) : withdrawals.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={24} className="text-slate-300" />
              </div>
              <p className="text-sm font-black text-slate-800 uppercase tracking-widest">Tudo zerado!</p>
              <p className="text-xs text-slate-500 mt-1">Nenhum saque encontrado para este filtro.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {withdrawals.map((w) => (
                <div key={w.id} className="p-5 hover:bg-slate-50 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4">
                  
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-full overflow-hidden flex-shrink-0 border-2 border-white shadow-sm">
                      {w.user.photoUrl ? (
                        <img src={w.user.photoUrl} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400 font-black">
                          {w.user.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="font-black text-slate-800 text-sm flex items-center gap-2">
                        {w.user.name}
                        {getStatusBadge(w.status)}
                      </p>
                      <p className="text-[10px] font-bold text-slate-400 mt-1">ID: {w.id.split('-')[0]}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                        <Clock size={10} /> Solicitado em {formatDate(w.requestedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col md:items-end bg-slate-50 md:bg-transparent p-3 md:p-0 rounded-xl">
                    <p className="text-lg font-black text-blue-600">{formatCurrency(w.amount)}</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">CHAVE PIX:</span>
                      <span className="text-[10px] font-bold text-slate-700 bg-white md:bg-slate-100 px-2 py-0.5 rounded border border-slate-200 select-all">{w.pixKey}</span>
                    </div>
                    {w.rejectionReason && (
                      <p className="text-[9px] font-bold text-red-500 mt-1 max-w-[200px] truncate">
                        Motivo: {w.rejectionReason}
                      </p>
                    )}
                  </div>

                  {w.status === 'pending' && (
                    <div className="flex items-center gap-2 mt-2 md:mt-0">
                      <button 
                        onClick={() => openModal(w, 'reject')}
                        disabled={actionLoading === w.id}
                        className="flex-1 md:flex-none px-4 py-2.5 rounded-xl border border-red-200 text-red-600 text-[10px] font-black uppercase tracking-widest hover:bg-red-50 transition-all disabled:opacity-50"
                      >
                        Recusar
                      </button>
                      <button 
                        onClick={() => openModal(w, 'approve')}
                        disabled={actionLoading === w.id}
                        className="flex-1 md:flex-none px-4 py-2.5 rounded-xl bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-md shadow-blue-600/20 disabled:opacity-50 flex items-center justify-center"
                      >
                        {actionLoading === w.id ? <Loader2 size={14} className="animate-spin" /> : 'Aprovar PIX'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          
          {/* Paginação */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50">
              <button 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold disabled:opacity-50"
              >
                Anterior
              </button>
              <span className="text-xs font-bold text-slate-500">Página {page} de {totalPages}</span>
              <button 
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold disabled:opacity-50"
              >
                Próxima
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Ação */}
      {modalType && selectedWithdrawal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-[2rem] w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-6 border-b border-slate-100">
              <h3 className={`font-black uppercase tracking-widest flex items-center gap-2 ${modalType === 'approve' ? 'text-blue-600' : 'text-red-600'}`}>
                {modalType === 'approve' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
                {modalType === 'approve' ? 'Confirmar Pagamento' : 'Recusar Saque'}
              </h3>
              <button onClick={() => setModalType(null)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Detalhes do recebedor</p>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-slate-600">{selectedWithdrawal.user.name}</span>
                  <span className="text-lg font-black text-slate-800">{formatCurrency(selectedWithdrawal.amount)}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-500">Chave PIX:</span>
                  <span className="font-mono text-sm font-black text-slate-800 select-all">{selectedWithdrawal.pixKey}</span>
                </div>
              </div>

              {modalType === 'approve' && (
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex items-start gap-3">
                  <ShieldCheck size={18} className="text-blue-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] font-black text-blue-800 uppercase tracking-widest mb-1">Ação Irreversível</p>
                    <p className="text-xs font-bold text-blue-600">Ao clicar em confirmar, você atesta que já realizou a transferência PIX manualmente pelo banco. O motorista será notificado.</p>
                  </div>
                </div>
              )}

              {modalType === 'reject' && (
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Motivo da Recusa (obrigatório)</label>
                  <textarea 
                    placeholder="Ex: Chave PIX inválida, nome da conta diferente..."
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl p-3 text-sm font-bold text-slate-700 outline-none focus:border-red-500 transition-all min-h-[100px] resize-none"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                  />
                  <p className="text-[9px] text-slate-400 mt-1 font-bold">O valor será devolvido à carteira do motorista.</p>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-3">
              <button 
                onClick={() => setModalType(null)}
                className="flex-1 py-3.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:bg-slate-200 transition-all"
              >
                Cancelar
              </button>
              <button 
                onClick={modalType === 'approve' ? handleApprove : handleReject}
                disabled={actionLoading === selectedWithdrawal.id}
                className={`flex-1 py-3.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-white transition-all shadow-md flex items-center justify-center gap-2 ${
                  modalType === 'approve' 
                    ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20' 
                    : 'bg-red-600 hover:bg-red-700 shadow-red-600/20'
                }`}
              >
                {actionLoading === selectedWithdrawal.id ? <Loader2 size={16} className="animate-spin" /> : (modalType === 'approve' ? 'Confirmar Transferência' : 'Recusar e Devolver')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
